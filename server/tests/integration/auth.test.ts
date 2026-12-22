import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { UserRole, UserStatus } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

interface StoredUser {
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
  lastLoginAt: Date | null;
  createdAt: Date;
  profile: {
    firstName: string;
    lastName: string;
    phone: string | null;
    kycStatus: string;
    preferredCurrency: string;
  };
}

interface StoredRefreshToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  userAgent?: string | null;
  ipAddress?: string | null;
}

const { db, mockPrisma } = vi.hoisted(() => {
  const db = {
    users: [] as StoredUser[],
    refreshTokens: [] as StoredRefreshToken[],
    auditLogs: [] as Record<string, unknown>[],
  };

  const toSafeUser = (user: StoredUser) => {
    const { passwordHash: _omit, ...safe } = user;
    return safe;
  };

  const mockPrisma = {
    user: {
      findUnique: vi.fn(async ({ where, select }: { where: { id?: string; email?: string }; select?: Record<string, unknown> }) => {
        const user = db.users.find((u) => (where.email ? u.email === where.email : u.id === where.id));
        if (!user) return null;
        if (select && 'passwordHash' in select && select.passwordHash) {
          return { ...user };
        }
        return toSafeUser(user);
      }),
      create: vi.fn(async ({ data }: { data: {
        email: string;
        passwordHash: string;
        role: UserRole;
        status: UserStatus;
        profile: { create: StoredUser['profile'] };
      } }) => {
        const created: StoredUser = {
          id: crypto.randomUUID(),
          email: data.email,
          passwordHash: data.passwordHash,
          role: data.role,
          status: data.status,
          lastLoginAt: null,
          createdAt: new Date(),
          profile: data.profile.create,
        };
        db.users.push(created);
        return toSafeUser(created);
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Partial<StoredUser> }) => {
        const user = db.users.find((u) => u.id === where.id);
        if (!user) throw new Error('User not found');
        Object.assign(user, data);
        return toSafeUser(user);
      }),
    },
    refreshToken: {
      create: vi.fn(async ({ data }: { data: Omit<StoredRefreshToken, 'id' | 'revokedAt'> }) => {
        const record: StoredRefreshToken = {
          id: crypto.randomUUID(),
          revokedAt: null,
          ...data,
        };
        db.refreshTokens.push(record);
        return record;
      }),
      findUnique: vi.fn(async ({ where }: { where: { tokenHash: string } }) => {
        const record = db.refreshTokens.find((t) => t.tokenHash === where.tokenHash);
        if (!record) return null;
        const user = db.users.find((u) => u.id === record.userId);
        if (!user) return null;
        return { ...record, user: toSafeUser(user) };
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Partial<StoredRefreshToken> }) => {
        const record = db.refreshTokens.find((t) => t.id === where.id);
        if (record) Object.assign(record, data);
        return record;
      }),
      updateMany: vi.fn(async ({ where, data }: { where: { tokenHash: string; revokedAt: null }; data: Partial<StoredRefreshToken> }) => {
        let count = 0;
        for (const record of db.refreshTokens) {
          if (record.tokenHash === where.tokenHash && record.revokedAt === where.revokedAt) {
            Object.assign(record, data);
            count += 1;
          }
        }
        return { count };
      }),
    },
    auditLog: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        db.auditLogs.push(data);
        return data;
      }),
    },
    $transaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn(mockPrisma)),
    $queryRaw: vi.fn(async () => [{ '?column?': 1 }]),
  };

  return { db, mockPrisma };
});

vi.mock('../../src/config/prisma', () => ({ prisma: mockPrisma }));

import { createApp } from '../../src/app';
import { signAccessToken } from '../../src/utils/tokens';

const app = createApp();

const validRegistration = {
  firstName: 'Claire',
  lastName: 'Bennett',
  email: 'Claire.Test@novabank.demo',
  phone: '+1-555-0142',
  password: 'StrongPassword!9',
};

describe('Authentication & RBAC API', () => {
  beforeEach(() => {
    db.users = [];
    db.refreshTokens = [];
    db.auditLogs = [];
  });

  it('registers a customer, hashes password with bcrypt, enforces CUSTOMER role, and sets httpOnly cookie', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...validRegistration, role: 'ADMIN' }); // Attempted privilege escalation

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user.email).toBe('claire.test@novabank.demo');
    expect(res.body.data.user.role).toBe(UserRole.CUSTOMER);
    expect(res.body.data.user.passwordHash).toBeUndefined();

    const setCookies = res.headers['set-cookie'];
    expect(setCookies).toBeDefined();
    expect(setCookies[0]).toContain('novabank_refresh_token=');
    expect(setCookies[0]).toContain('HttpOnly');

    // Confirm password is never stored in plain text
    expect(db.users).toHaveLength(1);
    expect(db.users[0].passwordHash).not.toBe(validRegistration.password);
    expect(await bcrypt.compare(validRegistration.password, db.users[0].passwordHash)).toBe(true);
    expect(db.refreshTokens).toHaveLength(1);
    expect(db.auditLogs[0].action).toBe('USER_REGISTERED');
  });

  it('rejects registration with weak password or invalid email', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      firstName: 'A',
      lastName: 'B',
      email: 'not-an-email',
      password: 'weak',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toBeDefined();
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/v1/auth/register').send(validRegistration);
    const dup = await request(app).post('/api/v1/auth/register').send(validRegistration);

    expect(dup.status).toBe(409);
    expect(dup.body.success).toBe(false);
  });

  it('logs in with valid credentials and returns safe user + token', async () => {
    await request(app).post('/api/v1/auth/register').send(validRegistration);

    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'claire.test@novabank.demo',
      password: validRegistration.password,
    });

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.user.lastLoginAt).toBeTruthy();
  });

  it('returns identical generic 401 for wrong password and unknown email', async () => {
    await request(app).post('/api/v1/auth/register').send(validRegistration);

    const wrongPass = await request(app).post('/api/v1/auth/login').send({
      email: 'claire.test@novabank.demo',
      password: 'WrongPassword!1',
    });
    const unknownEmail = await request(app).post('/api/v1/auth/login').send({
      email: 'nobody@novabank.demo',
      password: 'WrongPassword!1',
    });

    expect(wrongPass.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPass.body.message).toBe(unknownEmail.body.message);
  });

  it('rejects login for suspended accounts with 403', async () => {
    await request(app).post('/api/v1/auth/register').send(validRegistration);
    db.users[0].status = UserStatus.SUSPENDED;

    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'claire.test@novabank.demo',
      password: validRegistration.password,
    });

    expect(res.status).toBe(403);
  });

  it('protects /me against missing or invalid bearer tokens', async () => {
    const missing = await request(app).get('/api/v1/auth/me');
    expect(missing.status).toBe(401);

    const invalid = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(invalid.status).toBe(401);
  });

  it('returns profile for valid bearer token on /me', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send(validRegistration);
    const token = reg.body.data.accessToken as string;

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('claire.test@novabank.demo');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it('enforces RBAC on /admin-check (403 for CUSTOMER, 200 for ADMIN)', async () => {
    const customerToken = signAccessToken({
      id: 'cust-1',
      email: 'cust@novabank.demo',
      role: UserRole.CUSTOMER,
    });
    const adminToken = signAccessToken({
      id: 'admin-1',
      email: 'admin@novabank.demo',
      role: UserRole.ADMIN,
    });

    const denied = await request(app)
      .get('/api/v1/auth/admin-check')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(denied.status).toBe(403);

    const allowed = await request(app)
      .get('/api/v1/auth/admin-check')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allowed.status).toBe(200);
  });

  it('rotates refresh token on /refresh and rejects revoked token reuse', async () => {
    const agent = request.agent(app);
    const reg = await agent.post('/api/v1/auth/register').send(validRegistration);
    const originalCookie = reg.headers['set-cookie'][0];

    const refreshed = await agent.post('/api/v1/auth/refresh');
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.data.accessToken).toBeTruthy();
    expect(db.refreshTokens[0].revokedAt).not.toBeNull();

    // Replaying the revoked old cookie must fail
    const replay = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', originalCookie);
    expect(replay.status).toBe(401);
  });

  it('revokes refresh token and clears cookie on /logout', async () => {
    const agent = request.agent(app);
    await agent.post('/api/v1/auth/register').send(validRegistration);

    const out = await agent.post('/api/v1/auth/logout');
    expect(out.status).toBe(200);
    expect(db.refreshTokens[0].revokedAt).not.toBeNull();
    expect(out.headers['set-cookie'][0]).toContain('novabank_refresh_token=;');

    const afterLogout = await agent.post('/api/v1/auth/refresh');
    expect(afterLogout.status).toBe(401);
  });
});
