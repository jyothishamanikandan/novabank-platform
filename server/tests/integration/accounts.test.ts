import { Prisma, UserRole } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockFindMany = vi.hoisted(() => vi.fn());
vi.mock('../../src/config/prisma', () => ({
  prisma: {
    bankAccount: {
      findMany: mockFindMany,
    },
  },
}));

import { createApp } from '../../src/app';
import { signAccessToken } from '../../src/utils/tokens';

const app = createApp();
const accessToken = signAccessToken({
  id: 'customer-1',
  email: 'customer@novabank.demo',
  role: UserRole.CUSTOMER,
});

describe('Accounts API', () => {
  beforeEach(() => {
    mockFindMany.mockReset();
  });

  it('requires an authenticated access token', async () => {
    const response = await request(app).get('/api/v1/accounts');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(mockFindMany).not.toHaveBeenCalled();
  });

  it('documents the endpoint with bearer authentication', async () => {
    const response = await request(app).get('/api/docs.json');

    expect(response.status).toBe(200);
    expect(response.body.paths['/v1/accounts'].get.security).toEqual([{ bearerAuth: [] }]);
  });

  it('returns only masked account details for the authenticated user in newest-first order', async () => {
    const createdAt = new Date('2026-12-20T12:00:00.000Z');
    mockFindMany.mockResolvedValueOnce([
      {
        id: 'account-1',
        accountNumber: 'NVB1234567812345811',
        nickname: 'Everyday Checking',
        accountType: 'CHECKING',
        currency: 'USD',
        balance: new Prisma.Decimal('1250.50'),
        dailyTransferLimit: new Prisma.Decimal('10000.00'),
        status: 'ACTIVE',
        createdAt,
      },
    ]);

    const response = await request(app)
      .get('/api/v1/accounts?userId=another-user')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ userId: 'another-user' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: [
        {
          id: 'account-1',
          nickname: 'Everyday Checking',
          accountType: 'CHECKING',
          maskedNumber: '•••• 5811',
          currency: 'USD',
          balance: 1250.5,
          dailyLimit: 10000,
          status: 'ACTIVE',
          createdAt: createdAt.toISOString(),
        },
      ],
    });
    expect(response.body.data[0].accountNumber).toBeUndefined();
    expect(mockFindMany).toHaveBeenCalledWith({
      where: { userId: 'customer-1' },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        accountNumber: true,
        nickname: true,
        accountType: true,
        currency: true,
        balance: true,
        dailyTransferLimit: true,
        status: true,
        createdAt: true,
      },
    });
  });
});
