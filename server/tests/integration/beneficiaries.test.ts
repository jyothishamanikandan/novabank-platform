import { Prisma, UserRole } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  beneficiaryCreate: vi.fn(),
  beneficiaryDeleteMany: vi.fn(),
  beneficiaryFindMany: vi.fn(),
  beneficiaryUpdate: vi.fn(),
}));

vi.mock('../../src/config/prisma', () => ({
  prisma: {
    beneficiary: {
      create: mocks.beneficiaryCreate,
      deleteMany: mocks.beneficiaryDeleteMany,
      findMany: mocks.beneficiaryFindMany,
      update: mocks.beneficiaryUpdate,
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
const beneficiaryId = '00000000-0000-4000-8000-000000000004';
const createInput = {
  name: 'Taylor Morgan',
  bankName: 'Northstar Bank',
  accountNumber: '987654321012',
  routingCode: '021000021',
  nickname: 'Rent',
};
const beneficiaryRecord = {
  id: beneficiaryId,
  name: createInput.name,
  bankName: createInput.bankName,
  accountNumber: createInput.accountNumber,
  routingCode: createInput.routingCode,
  nickname: createInput.nickname,
};
const safeBeneficiary = {
  id: beneficiaryId,
  name: createInput.name,
  bankName: createInput.bankName,
  nickname: createInput.nickname,
  maskedAccountNumber: '•••• 1012',
};

function prismaError(code: string): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Mock Prisma error', {
    code,
    clientVersion: 'test',
  });
}

describe('Beneficiaries API', () => {
  beforeEach(() => {
    mocks.beneficiaryCreate.mockReset();
    mocks.beneficiaryDeleteMany.mockReset();
    mocks.beneficiaryFindMany.mockReset();
    mocks.beneficiaryUpdate.mockReset();
  });

  it('requires authentication', async () => {
    const response = await request(app).get('/api/v1/beneficiaries');

    expect(response.status).toBe(401);
    expect(mocks.beneficiaryFindMany).not.toHaveBeenCalled();
  });

  it('requires authentication for create, update, and delete', async () => {
    const createResponse = await request(app)
      .post('/api/v1/beneficiaries')
      .send(createInput);
    const updateResponse = await request(app)
      .patch(`/api/v1/beneficiaries/${beneficiaryId}`)
      .send({ nickname: 'Updated' });
    const deleteResponse = await request(app).delete(
      `/api/v1/beneficiaries/${beneficiaryId}`
    );

    expect(createResponse.status).toBe(401);
    expect(updateResponse.status).toBe(401);
    expect(deleteResponse.status).toBe(401);
    expect(mocks.beneficiaryCreate).not.toHaveBeenCalled();
    expect(mocks.beneficiaryUpdate).not.toHaveBeenCalled();
    expect(mocks.beneficiaryDeleteMany).not.toHaveBeenCalled();
  });

  it('returns only the authenticated user beneficiaries with safe selection fields', async () => {
    mocks.beneficiaryFindMany.mockResolvedValueOnce([
      {
        ...beneficiaryRecord,
      },
    ]);

    const response = await request(app)
      .get('/api/v1/beneficiaries?userId=another-user')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: [safeBeneficiary],
    });
    expect(response.body.data[0].accountNumber).toBeUndefined();
    expect(response.body.data[0].routingCode).toBeUndefined();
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

  it('creates an authenticated customer beneficiary and returns only masked account details', async () => {
    mocks.beneficiaryCreate.mockResolvedValueOnce(beneficiaryRecord);

    const response = await request(app)
      .post('/api/v1/beneficiaries')
      .set('Authorization', `Bearer ${accessToken}`)
      .send(createInput);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ success: true, data: safeBeneficiary });
    expect(response.body.data.accountNumber).toBeUndefined();
    expect(response.body.data.routingCode).toBeUndefined();
    expect(response.body.data.userId).toBeUndefined();
    expect(mocks.beneficiaryCreate).toHaveBeenCalledWith({
      data: { ...createInput, userId: 'customer-1' },
      select: {
        id: true,
        name: true,
        bankName: true,
        nickname: true,
        accountNumber: true,
      },
    });
  });

  it('updates an owned beneficiary and returns only masked account details', async () => {
    const updatedRecord = { ...beneficiaryRecord, nickname: 'Utilities' };
    mocks.beneficiaryUpdate.mockResolvedValueOnce(updatedRecord);

    const response = await request(app)
      .patch(`/api/v1/beneficiaries/${beneficiaryId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ nickname: 'Utilities' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: { ...safeBeneficiary, nickname: 'Utilities' },
    });
    expect(response.body.data.accountNumber).toBeUndefined();
    expect(response.body.data.userId).toBeUndefined();
    expect(mocks.beneficiaryUpdate).toHaveBeenCalledWith({
      where: { id: beneficiaryId, userId: 'customer-1' },
      data: { nickname: 'Utilities' },
      select: {
        id: true,
        name: true,
        bankName: true,
        nickname: true,
        accountNumber: true,
      },
    });
  });

  it('deletes an owned beneficiary using both its ID and authenticated user ID', async () => {
    mocks.beneficiaryDeleteMany.mockResolvedValueOnce({ count: 1 });

    const response = await request(app)
      .delete(`/api/v1/beneficiaries/${beneficiaryId}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(204);
    expect(mocks.beneficiaryDeleteMany).toHaveBeenCalledWith({
      where: { id: beneficiaryId, userId: 'customer-1' },
    });
  });

  it('rejects invalid create and update input before database writes', async () => {
    const invalidCreate = await request(app)
      .post('/api/v1/beneficiaries')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ bankName: 'Northstar Bank', accountNumber: '1234' });
    const emptyUpdate = await request(app)
      .patch(`/api/v1/beneficiaries/${beneficiaryId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({});
    const invalidId = await request(app)
      .patch('/api/v1/beneficiaries/not-a-uuid')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ nickname: 'Updated' });
    const forbiddenField = await request(app)
      .post('/api/v1/beneficiaries')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ ...createInput, userId: 'another-user' });

    expect(invalidCreate.status).toBe(400);
    expect(emptyUpdate.status).toBe(400);
    expect(invalidId.status).toBe(400);
    expect(forbiddenField.status).toBe(400);
    expect(mocks.beneficiaryCreate).not.toHaveBeenCalled();
    expect(mocks.beneficiaryUpdate).not.toHaveBeenCalled();
  });

  it('returns 409 when creation or update duplicates a bank and account number', async () => {
    mocks.beneficiaryCreate.mockRejectedValueOnce(prismaError('P2002'));
    mocks.beneficiaryUpdate.mockRejectedValueOnce(prismaError('P2002'));

    const createResponse = await request(app)
      .post('/api/v1/beneficiaries')
      .set('Authorization', `Bearer ${accessToken}`)
      .send(createInput);
    const updateResponse = await request(app)
      .patch(`/api/v1/beneficiaries/${beneficiaryId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ accountNumber: 'another-account' });

    expect(createResponse.status).toBe(409);
    expect(updateResponse.status).toBe(409);
  });

  it('returns 404 for nonexistent beneficiary IDs', async () => {
    mocks.beneficiaryUpdate.mockRejectedValueOnce(prismaError('P2025'));
    mocks.beneficiaryDeleteMany.mockResolvedValueOnce({ count: 0 });

    const updateResponse = await request(app)
      .patch(`/api/v1/beneficiaries/${beneficiaryId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ nickname: 'Updated' });
    const deleteResponse = await request(app)
      .delete(`/api/v1/beneficiaries/${beneficiaryId}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(updateResponse.status).toBe(404);
    expect(deleteResponse.status).toBe(404);
  });

  it("returns 404 when updating or deleting another customer's beneficiary", async () => {
    mocks.beneficiaryUpdate.mockRejectedValueOnce(prismaError('P2025'));
    mocks.beneficiaryDeleteMany.mockResolvedValueOnce({ count: 0 });

    const updateResponse = await request(app)
      .patch(`/api/v1/beneficiaries/${beneficiaryId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ nickname: 'Unauthorized change' });
    const deleteResponse = await request(app)
      .delete(`/api/v1/beneficiaries/${beneficiaryId}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(updateResponse.status).toBe(404);
    expect(deleteResponse.status).toBe(404);
    expect(mocks.beneficiaryUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: beneficiaryId, userId: 'customer-1' },
      })
    );
    expect(mocks.beneficiaryDeleteMany).toHaveBeenCalledWith({
      where: { id: beneficiaryId, userId: 'customer-1' },
    });
  });

  it('documents bearer authentication in Swagger', async () => {
    const response = await request(app).get('/api/docs.json');

    expect(response.status).toBe(200);
    expect(response.body.paths['/v1/beneficiaries'].get.security).toEqual([
      { bearerAuth: [] },
    ]);
    expect(response.body.paths['/v1/beneficiaries'].post.security).toEqual([
      { bearerAuth: [] },
    ]);
    expect(
      response.body.paths['/v1/beneficiaries/{beneficiaryId}'].patch.security
    ).toEqual([{ bearerAuth: [] }]);
    expect(
      response.body.paths['/v1/beneficiaries/{beneficiaryId}'].delete.security
    ).toEqual([{ bearerAuth: [] }]);
  });
});
