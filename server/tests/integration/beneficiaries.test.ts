import { UserRole } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  beneficiaryFindMany: vi.fn(),
}));

vi.mock('../../src/config/prisma', () => ({
  prisma: {
    beneficiary: {
      findMany: mocks.beneficiaryFindMany,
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

describe('Beneficiaries API', () => {
  beforeEach(() => {
    mocks.beneficiaryFindMany.mockReset();
  });

  it('requires authentication', async () => {
    const response = await request(app).get('/api/v1/beneficiaries');

    expect(response.status).toBe(401);
    expect(mocks.beneficiaryFindMany).not.toHaveBeenCalled();
  });

  it('returns only the authenticated user beneficiaries with safe selection fields', async () => {
    mocks.beneficiaryFindMany.mockResolvedValueOnce([
      {
        id: 'beneficiary-1',
        name: 'Taylor Morgan',
        bankName: 'Northstar Bank',
        nickname: 'Rent',
        accountNumber: '987654321012',
      },
    ]);

    const response = await request(app)
      .get('/api/v1/beneficiaries?userId=another-user')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: [
        {
          id: 'beneficiary-1',
          name: 'Taylor Morgan',
          bankName: 'Northstar Bank',
          nickname: 'Rent',
          maskedAccountNumber: '•••• 1012',
        },
      ],
    });
    expect(response.body.data[0].accountNumber).toBeUndefined();
    expect(mocks.beneficiaryFindMany).toHaveBeenCalledWith({
      where: { userId: 'customer-1' },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        name: true,
        bankName: true,
        nickname: true,
        accountNumber: true,
      },
    });
  });

  it('documents bearer authentication in Swagger', async () => {
    const response = await request(app).get('/api/docs.json');

    expect(response.status).toBe(200);
    expect(response.body.paths['/v1/beneficiaries'].get.security).toEqual([
      { bearerAuth: [] },
    ]);
  });
});
