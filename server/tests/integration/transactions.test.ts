import { Prisma, UserRole } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockAccountFindFirst, mockTransactionCount, mockTransactionFindMany } = vi.hoisted(() => ({
  mockAccountFindFirst: vi.fn(),
  mockTransactionCount: vi.fn(),
  mockTransactionFindMany: vi.fn(),
}));

vi.mock('../../src/config/prisma', () => ({
  prisma: {
    bankAccount: {
      findFirst: mockAccountFindFirst,
    },
    transaction: {
      count: mockTransactionCount,
      findMany: mockTransactionFindMany,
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
const ownedAccountId = 'c0a80101-0000-4000-8000-000000000001';
const otherAccountId = 'c0a80101-0000-4000-8000-000000000002';

function makeTransaction(overrides: Record<string, unknown> = {}) {
  return {
    id: 'transaction-1',
    accountId: ownedAccountId,
    direction: 'DEBIT',
    category: 'CARD',
    amount: new Prisma.Decimal('25.50'),
    balanceAfter: new Prisma.Decimal('974.50'),
    description: 'Coffee shop purchase',
    counterpartyName: 'Northstar Cafe',
    referenceNumber: 'NVB-TX-001',
    occurredAt: new Date('2026-12-20T12:00:00.000Z'),
    account: {
      nickname: 'Everyday Checking',
      accountNumber: 'NVB1234567812345811',
      currency: 'USD',
    },
    ...overrides,
  };
}

describe('Transactions API', () => {
  beforeEach(() => {
    mockAccountFindFirst.mockReset();
    mockTransactionCount.mockReset();
    mockTransactionFindMany.mockReset();
    mockTransactionCount.mockResolvedValue(0);
    mockTransactionFindMany.mockResolvedValue([]);
  });

  it('requires an authenticated access token', async () => {
    const response = await request(app).get('/api/v1/transactions');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(mockTransactionFindMany).not.toHaveBeenCalled();
  });

  it('documents the endpoint with bearer authentication', async () => {
    const response = await request(app).get('/api/docs.json');

    expect(response.status).toBe(200);
    expect(response.body.paths['/v1/transactions'].get.security).toEqual([{ bearerAuth: [] }]);
  });

  it('returns only the authenticated user transactions with masked account details and pagination', async () => {
    mockTransactionCount.mockResolvedValueOnce(12);
    mockTransactionFindMany.mockResolvedValueOnce([
      makeTransaction({
        id: 'transaction-z',
        occurredAt: new Date('2026-12-20T12:00:00.000Z'),
      }),
      makeTransaction({
        id: 'transaction-a',
        occurredAt: new Date('2026-12-20T12:00:00.000Z'),
      }),
    ]);

    const response = await request(app)
      .get('/api/v1/transactions?page=2&limit=2&userId=another-user')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: [
        {
          id: 'transaction-z',
          accountId: ownedAccountId,
          accountNickname: 'Everyday Checking',
          maskedAccountNumber: '•••• 5811',
          currency: 'USD',
          direction: 'DEBIT',
          category: 'CARD',
          amount: 25.5,
          balanceAfter: 974.5,
          description: 'Coffee shop purchase',
          counterpartyName: 'Northstar Cafe',
          referenceNumber: 'NVB-TX-001',
          occurredAt: '2026-12-20T12:00:00.000Z',
        },
        {
          id: 'transaction-a',
          accountId: ownedAccountId,
          accountNickname: 'Everyday Checking',
          maskedAccountNumber: '•••• 5811',
          currency: 'USD',
          direction: 'DEBIT',
          category: 'CARD',
          amount: 25.5,
          balanceAfter: 974.5,
          description: 'Coffee shop purchase',
          counterpartyName: 'Northstar Cafe',
          referenceNumber: 'NVB-TX-001',
          occurredAt: '2026-12-20T12:00:00.000Z',
        },
      ],
      meta: { page: 2, limit: 2, total: 12, totalPages: 6 },
    });
    expect(response.body.data[0].accountNumber).toBeUndefined();
    expect(response.body.data[0].maskedAccountNumber).not.toContain('12345678');
    expect(mockTransactionFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { account: { is: { userId: 'customer-1' } } },
        orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
        skip: 2,
        take: 2,
      })
    );
    expect(mockTransactionCount).toHaveBeenCalledWith({
      where: { account: { is: { userId: 'customer-1' } } },
    });
  });

  it('verifies account ownership before applying an account filter', async () => {
    mockAccountFindFirst.mockResolvedValueOnce(null);

    const response = await request(app)
      .get(`/api/v1/transactions?accountId=${otherAccountId}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(mockAccountFindFirst).toHaveBeenCalledWith({
      where: { id: otherAccountId, userId: 'customer-1' },
      select: { id: true },
    });
    expect(mockTransactionFindMany).not.toHaveBeenCalled();
  });

  it('applies direction, category, date, and search filters', async () => {
    mockAccountFindFirst.mockResolvedValueOnce({ id: ownedAccountId });

    const response = await request(app)
      .get(
        `/api/v1/transactions?accountId=${ownedAccountId}&direction=CREDIT&category=DEPOSIT&fromDate=2026-12-01T00%3A00%3A00.000Z&toDate=2026-12-31T23%3A59%3A59.999Z&search=Payroll`
      )
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(mockTransactionFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          account: { is: { userId: 'customer-1' } },
          accountId: ownedAccountId,
          direction: 'CREDIT',
          category: 'DEPOSIT',
          occurredAt: {
            gte: new Date('2026-12-01T00:00:00.000Z'),
            lte: new Date('2026-12-31T23:59:59.999Z'),
          },
          OR: [
            { description: { contains: 'Payroll', mode: 'insensitive' } },
            { counterpartyName: { contains: 'Payroll', mode: 'insensitive' } },
            { referenceNumber: { contains: 'Payroll', mode: 'insensitive' } },
          ],
        },
      })
    );
  });

  it('rejects invalid filters and reversed date ranges', async () => {
    const invalidDirection = await request(app)
      .get('/api/v1/transactions?direction=INCOMING')
      .set('Authorization', `Bearer ${accessToken}`);
    const reversedDates = await request(app)
      .get(
        '/api/v1/transactions?fromDate=2026-12-31T00%3A00%3A00.000Z&toDate=2026-12-01T00%3A00%3A00.000Z'
      )
      .set('Authorization', `Bearer ${accessToken}`);

    expect(invalidDirection.status).toBe(400);
    expect(reversedDates.status).toBe(400);
    expect(mockTransactionFindMany).not.toHaveBeenCalled();
  });
});
