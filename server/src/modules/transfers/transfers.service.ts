import {
  AccountStatus,
  Prisma,
  TransferStatus,
  TransferType,
} from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { generateReferenceNumber } from '../../utils/accountNumber';
import type { TransferBodyInput } from './transfers.validator';

interface LockedAccount {
  id: string;
  userId: string;
  nickname: string;
  currency: string;
  balance: Prisma.Decimal;
  dailyTransferLimit: Prisma.Decimal;
  status: AccountStatus;
}

const transferInclude = {
  fromAccount: {
    select: { id: true, userId: true, nickname: true, accountNumber: true },
  },
  toAccount: {
    select: { id: true, userId: true, nickname: true, accountNumber: true },
  },
  beneficiary: {
    select: {
      id: true,
      userId: true,
      name: true,
      bankName: true,
      nickname: true,
      accountNumber: true,
    },
  },
  transactions: {
    orderBy: [{ occurredAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      accountId: true,
      direction: true,
      amount: true,
      balanceAfter: true,
      referenceNumber: true,
      occurredAt: true,
    },
  },
} satisfies Prisma.TransferInclude;

type TransferWithDetails = Prisma.TransferGetPayload<{ include: typeof transferInclude }>;

function maskAccountNumber(accountNumber: string): string {
  const visibleDigits = accountNumber.length > 4 ? accountNumber.slice(-4) : '••••';
  return `•••• ${visibleDigits}`;
}

function toTransferResponse(transfer: TransferWithDetails) {
  return {
    id: transfer.id,
    referenceNumber: transfer.referenceNumber,
    transferType: transfer.transferType,
    status: transfer.status,
    amount: transfer.amount.toFixed(2),
    currency: transfer.currency,
    description: transfer.description,
    createdAt: transfer.createdAt.toISOString(),
    fromAccount: {
      id: transfer.fromAccount.id,
      nickname: transfer.fromAccount.nickname,
      maskedNumber: maskAccountNumber(transfer.fromAccount.accountNumber),
    },
    toAccount: transfer.toAccount
      ? {
          id: transfer.toAccount.id,
          nickname: transfer.toAccount.nickname,
          maskedNumber: maskAccountNumber(transfer.toAccount.accountNumber),
        }
      : null,
    beneficiary: transfer.beneficiary
      ? {
          id: transfer.beneficiary.id,
          name: transfer.beneficiary.name,
          bankName: transfer.beneficiary.bankName,
          nickname: transfer.beneficiary.nickname,
          maskedAccountNumber: maskAccountNumber(transfer.beneficiary.accountNumber),
        }
      : null,
    transactions: transfer.transactions.map((transaction) => ({
      id: transaction.id,
      accountId: transaction.accountId,
      direction: transaction.direction,
      amount: transaction.amount.toFixed(2),
      balanceAfter: transaction.balanceAfter.toFixed(2),
      referenceNumber: transaction.referenceNumber,
      occurredAt: transaction.occurredAt.toISOString(),
    })),
  };
}

async function findTransferByIdempotencyKey(
  tx: Prisma.TransactionClient,
  idempotencyKey: string
): Promise<TransferWithDetails | null> {
  return tx.transfer.findUnique({
    where: { idempotencyKey },
    include: transferInclude,
  });
}

function replayExistingTransfer(
  transfer: TransferWithDetails,
  userId: string,
  input: TransferBodyInput
) {
  const relatedRecordsOwned =
    transfer.fromAccount.userId === userId &&
    (!transfer.toAccountId || transfer.toAccount?.userId === userId) &&
    (!transfer.beneficiaryId || transfer.beneficiary?.userId === userId);

  if (!relatedRecordsOwned) {
    throw new AppError('Idempotency key is already in use.', 409);
  }

  const destinationMatches =
    input.transferType === TransferType.INTERNAL
      ? transfer.toAccountId === input.toAccountId && transfer.beneficiaryId === null
      : transfer.beneficiaryId === input.beneficiaryId && transfer.toAccountId === null;
  const requestMatches =
    transfer.fromAccountId === input.fromAccountId &&
    transfer.transferType === input.transferType &&
    transfer.amount.equals(input.amount) &&
    transfer.description === input.description &&
    destinationMatches;

  if (!requestMatches) {
    throw new AppError('Idempotency key was already used with different transfer data.', 409);
  }
  if (transfer.status !== TransferStatus.COMPLETED) {
    throw new AppError('The original transfer did not complete successfully.', 409);
  }

  return { transfer: toTransferResponse(transfer), replayed: true };
}

async function lockOwnedAccount(
  tx: Prisma.TransactionClient,
  accountId: string,
  userId: string
): Promise<LockedAccount | null> {
  const [account] = await tx.$queryRaw<LockedAccount[]>`
    SELECT
      id,
      user_id AS "userId",
      nickname,
      currency,
      balance,
      daily_transfer_limit AS "dailyTransferLimit",
      status
    FROM bank_accounts
    WHERE id = ${accountId} AND user_id = ${userId}
    FOR UPDATE
  `;
  return account ?? null;
}

async function lockAccounts(
  tx: Prisma.TransactionClient,
  accountIds: string[],
  userId: string
): Promise<Map<string, LockedAccount>> {
  const locked = new Map<string, LockedAccount>();
  for (const id of [...new Set(accountIds)].sort()) {
    const account = await lockOwnedAccount(tx, id, userId);
    if (account) locked.set(id, account);
  }
  return locked;
}

function getUtcDayRange(now: Date): { start: Date; end: Date } {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
}

async function performTransfer(
  tx: Prisma.TransactionClient,
  userId: string,
  input: TransferBodyInput
) {
  const existing = await findTransferByIdempotencyKey(tx, input.idempotencyKey);
  if (existing) return replayExistingTransfer(existing, userId, input);

  const destinationAccountId =
    input.transferType === TransferType.INTERNAL ? input.toAccountId : undefined;
  if (destinationAccountId === input.fromAccountId) {
    throw new AppError('Source and destination accounts must be different.', 400);
  }

  const accountIds = destinationAccountId
    ? [input.fromAccountId, destinationAccountId]
    : [input.fromAccountId];
  const accounts = await lockAccounts(tx, accountIds, userId);

  if (accounts.size !== accountIds.length) {
    throw new AppError('Account not found.', 404);
  }

  const existingAfterLock = await findTransferByIdempotencyKey(tx, input.idempotencyKey);
  if (existingAfterLock) return replayExistingTransfer(existingAfterLock, userId, input);

  const source = accounts.get(input.fromAccountId);
  const destination = destinationAccountId ? accounts.get(destinationAccountId) : undefined;
  if (!source || (destinationAccountId && !destination)) {
    throw new AppError('Account not found.', 404);
  }
  if (source.status !== AccountStatus.ACTIVE) {
    throw new AppError('Source account is not active.', 409);
  }
  if (destination && destination.status !== AccountStatus.ACTIVE) {
    throw new AppError('Destination account is not active.', 409);
  }
  if (destination && source.currency !== destination.currency) {
    throw new AppError('Cross-currency transfers are not supported.', 400);
  }
  if (source.balance.lessThan(input.amount)) {
    throw new AppError('Insufficient funds.', 409);
  }

  let beneficiary:
    | {
        id: string;
        name: string;
        bankName: string;
        accountNumber: string;
      }
    | null = null;
  if (input.transferType === TransferType.EXTERNAL_SIM) {
    beneficiary = await tx.beneficiary.findFirst({
      where: { id: input.beneficiaryId, userId },
      select: { id: true, name: true, bankName: true, accountNumber: true },
    });
    if (!beneficiary) {
      throw new AppError('Beneficiary not found.', 404);
    }
  }

  const now = new Date();
  const day = getUtcDayRange(now);
  const dailyOutgoing = await tx.transfer.aggregate({
    where: {
      fromAccountId: source.id,
      status: TransferStatus.COMPLETED,
      createdAt: { gte: day.start, lt: day.end },
    },
    _sum: { amount: true },
  });
  const alreadyTransferred = dailyOutgoing._sum.amount ?? new Prisma.Decimal(0);
  if (alreadyTransferred.plus(input.amount).greaterThan(source.dailyTransferLimit)) {
    throw new AppError('Daily transfer limit exceeded.', 409);
  }

  const sourceBalanceAfter = source.balance.minus(input.amount);
  const sourceUpdate = await tx.bankAccount.updateMany({
    where: {
      id: source.id,
      userId,
      status: AccountStatus.ACTIVE,
      balance: { gte: input.amount },
    },
    data: { balance: { decrement: input.amount } },
  });
  if (sourceUpdate.count !== 1) {
    throw new AppError('Source balance or status changed; please retry the transfer.', 409);
  }

  let destinationBalanceAfter: Prisma.Decimal | undefined;
  if (destination) {
    destinationBalanceAfter = destination.balance.plus(input.amount);
    const destinationUpdate = await tx.bankAccount.updateMany({
      where: {
        id: destination.id,
        userId,
        status: AccountStatus.ACTIVE,
      },
      data: { balance: { increment: input.amount } },
    });
    if (destinationUpdate.count !== 1) {
      throw new AppError('Destination balance or status changed; please retry the transfer.', 409);
    }
  }

  const referenceNumber = generateReferenceNumber('TRF');
  const transfer = await tx.transfer.create({
    data: {
      fromAccountId: source.id,
      toAccountId: destination?.id ?? null,
      beneficiaryId: beneficiary?.id ?? null,
      idempotencyKey: input.idempotencyKey,
      amount: input.amount,
      currency: source.currency,
      description: input.description,
      referenceNumber,
      transferType: input.transferType,
      status: TransferStatus.COMPLETED,
      createdAt: now,
    },
  });

  const counterpartyName = destination?.nickname ?? beneficiary?.name ?? 'External beneficiary';
  await tx.transaction.create({
    data: {
      accountId: source.id,
      transferId: transfer.id,
      direction: 'DEBIT',
      category: 'TRANSFER',
      amount: input.amount,
      balanceAfter: sourceBalanceAfter,
      description: input.description,
      counterpartyName,
      referenceNumber,
      occurredAt: now,
    },
  });

  if (destination && destinationBalanceAfter) {
    await tx.transaction.create({
      data: {
        accountId: destination.id,
        transferId: transfer.id,
        direction: 'CREDIT',
        category: 'TRANSFER',
        amount: input.amount,
        balanceAfter: destinationBalanceAfter,
        description: input.description,
        counterpartyName: source.nickname,
        referenceNumber,
        occurredAt: now,
      },
    });
  }

  const completed = await tx.transfer.findUnique({
    where: { id: transfer.id },
    include: transferInclude,
  });
  if (!completed) {
    throw new AppError('Transfer result could not be loaded.', 500);
  }

  return { transfer: toTransferResponse(completed), replayed: false };
}

function isPrismaError(
  error: unknown,
  code: string
): error is Prisma.PrismaClientKnownRequestError {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

async function lookupIdempotentTransfer(userId: string, input: TransferBodyInput) {
  const existing = await prisma.transfer.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
    include: transferInclude,
  });
  return existing ? replayExistingTransfer(existing, userId, input) : null;
}

export async function createCustomerTransfer(userId: string, input: TransferBodyInput) {
  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await prisma.$transaction(
        (tx) => performTransfer(tx, userId, input),
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
          maxWait: 5000,
          timeout: 10000,
        }
      );
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        const existing = await lookupIdempotentTransfer(userId, input);
        if (existing) return existing;
        throw error;
      }

      if (isPrismaError(error, 'P2034') && attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 20));
        continue;
      }

      if (isPrismaError(error, 'P2034')) {
        throw new AppError('Transfer could not be completed due to concurrent account activity. Please retry.', 409);
      }
      throw error;
    }
  }

  throw new AppError('Transfer could not be completed.', 500);
}
