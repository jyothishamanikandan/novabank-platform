import bcrypt from 'bcrypt';
import {
  AccountStatus,
  AccountType,
  KycStatus,
  Prisma,
  TransactionCategory,
  TransactionDirection,
  UserRole,
  UserStatus,
} from '@prisma/client';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import type { SafeUserResponse } from '../../types/auth';
import { AppError } from '../../utils/AppError';
import { generateAccountNumber, generateReferenceNumber } from '../../utils/accountNumber';
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/tokens';
import type { LoginInput, RegisterInput } from './auth.validator';

export interface AuthSessionResult {
  user: SafeUserResponse;
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

interface SessionMetadata {
  userAgent?: string;
  ipAddress?: string;
}

const safeUserSelect = {
  id: true,
  email: true,
  role: true,
  status: true,
  lastLoginAt: true,
  createdAt: true,
  profile: {
    select: {
      firstName: true,
      lastName: true,
      phone: true,
      kycStatus: true,
      preferredCurrency: true,
    },
  },
} as const;

const WELCOME_SIMULATED_BALANCE = new Prisma.Decimal('1000.00');

async function issueSession(
  user: SafeUserResponse,
  meta: SessionMetadata
): Promise<AuthSessionResult> {
  const accessToken = signAccessToken({ id: user.id, email: user.email, role: user.role });
  const { token: refreshToken, expiresAt } = signRefreshToken(user.id);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt,
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
    },
  });

  return {
    user,
    accessToken,
    refreshToken,
    refreshTokenExpiresAt: expiresAt,
  };
}

export async function registerCustomer(
  input: RegisterInput,
  meta: SessionMetadata = {}
): Promise<AuthSessionResult> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError('An account with this email address already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_SALT_ROUNDS);
  const accountNumber = generateAccountNumber('NVB');
  const referenceNumber = generateReferenceNumber('WEL');

  const createdUser = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        // Never accept role from public registration payload
        role: UserRole.CUSTOMER,
        status: UserStatus.ACTIVE,
        profile: {
          create: {
            firstName: input.firstName,
            lastName: input.lastName,
            phone: input.phone || null,
            kycStatus: KycStatus.PENDING,
            preferredCurrency: 'USD',
          },
        },
        accounts: {
          create: {
            accountNumber,
            accountType: AccountType.CHECKING,
            nickname: 'Everyday Checking',
            currency: 'USD',
            balance: WELCOME_SIMULATED_BALANCE,
            dailyTransferLimit: new Prisma.Decimal('10000.00'),
            status: AccountStatus.ACTIVE,
            transactions: {
              create: {
                direction: TransactionDirection.CREDIT,
                category: TransactionCategory.DEPOSIT,
                amount: WELCOME_SIMULATED_BALANCE,
                balanceAfter: WELCOME_SIMULATED_BALANCE,
                description: 'Simulated welcome starter balance',
                counterpartyName: 'NovaBank Demo Treasury',
                referenceNumber,
              },
            },
          },
        },
      },
      select: safeUserSelect,
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: 'USER_REGISTERED',
        entityType: 'User',
        entityId: user.id,
        ipAddress: meta.ipAddress,
        metadata: { email: user.email, starterAccount: accountNumber },
      },
    });

    return user;
  });

  return issueSession(createdUser, meta);
}

export async function loginUser(
  input: LoginInput,
  meta: SessionMetadata = {}
): Promise<AuthSessionResult> {
  const genericError = new AppError('Invalid email or password.', 401);

  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      ...safeUserSelect,
      passwordHash: true,
    },
  });

  if (!user) {
    throw genericError;
  }

  const passwordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordValid) {
    throw genericError;
  }

  if (user.status !== UserStatus.ACTIVE) {
    throw new AppError('This account is not active. Please contact support.', 403);
  }

  const lastLoginAt = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { lastLoginAt },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: 'USER_LOGIN',
        entityType: 'User',
        entityId: user.id,
        ipAddress: meta.ipAddress,
        metadata: { userAgent: meta.userAgent ?? null },
      },
    });
  });

  const { passwordHash: _omit, ...safeUser } = user;
  return issueSession({ ...safeUser, lastLoginAt }, meta);
}

export async function refreshUserSession(
  rawRefreshToken: string | undefined,
  meta: SessionMetadata = {}
): Promise<AuthSessionResult> {
  if (!rawRefreshToken) {
    throw new AppError('Refresh token is missing. Please sign in again.', 401);
  }

  let payload: { sub: string };
  try {
    payload = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new AppError('Invalid or expired refresh token.', 401);
  }

  const tokenHash = hashToken(rawRefreshToken);
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      revokedAt: true,
      user: { select: safeUserSelect },
    },
  });

  if (!stored || stored.revokedAt || stored.expiresAt <= new Date() || stored.userId !== payload.sub) {
    throw new AppError('Session is no longer valid. Please sign in again.', 401);
  }

  if (stored.user.status !== UserStatus.ACTIVE) {
    throw new AppError('This account is not active.', 403);
  }

  const accessToken = signAccessToken({
    id: stored.user.id,
    email: stored.user.email,
    role: stored.user.role,
  });
  const nextRefresh = signRefreshToken(stored.user.id);

  await prisma.$transaction(async (tx) => {
    await tx.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    await tx.refreshToken.create({
      data: {
        userId: stored.user.id,
        tokenHash: hashToken(nextRefresh.token),
        expiresAt: nextRefresh.expiresAt,
        userAgent: meta.userAgent,
        ipAddress: meta.ipAddress,
      },
    });
  });

  return {
    user: stored.user,
    accessToken,
    refreshToken: nextRefresh.token,
    refreshTokenExpiresAt: nextRefresh.expiresAt,
  };
}

export async function logoutUser(
  rawRefreshToken: string | undefined,
  actorId?: string,
  meta: SessionMetadata = {}
): Promise<void> {
  if (rawRefreshToken) {
    const tokenHash = hashToken(rawRefreshToken);
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  if (actorId) {
    await prisma.auditLog.create({
      data: {
        actorId,
        action: 'USER_LOGOUT',
        entityType: 'User',
        entityId: actorId,
        ipAddress: meta.ipAddress,
      },
    });
  }
}

export async function getCurrentUserProfile(userId: string): Promise<SafeUserResponse> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: safeUserSelect,
  });

  if (!user) {
    throw new AppError('User account not found.', 404);
  }

  return user;
}
