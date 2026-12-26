import { CardBrand, CardStatus, CardType, Prisma, UserRole } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  cardFindMany: vi.fn(),
  cardFindFirst: vi.fn(),
  cardUpdateMany: vi.fn(),
  auditLogCreate: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock('../../src/config/prisma', () => ({
  prisma: {
    card: {
      findMany: mocks.cardFindMany,
      findFirst: mocks.cardFindFirst,
      updateMany: mocks.cardUpdateMany,
    },
    $transaction: mocks.transaction,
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
const cardId = '00000000-0000-4000-8000-000000000005';
const transactionClient = {
  card: {
    findFirst: mocks.cardFindFirst,
    updateMany: mocks.cardUpdateMany,
  },
  auditLog: { create: mocks.auditLogCreate },
};
const cardRecord = {
  id: cardId,
  cardholderName: 'Taylor Morgan',
  maskedNumber: '•••• •••• •••• 4242',
  lastFour: '4242',
  brand: CardBrand.VISA,
  cardType: CardType.DEBIT,
  expiryMonth: 8,
  expiryYear: 2029,
  status: CardStatus.ACTIVE,
  dailyLimit: new Prisma.Decimal('2500.00'),
  onlineEnabled: true,
  contactlessEnabled: true,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  account: {
    id: 'account-1',
    nickname: 'Everyday Checking',
    accountType: 'CHECKING',
    currency: 'USD',
    accountNumber: '123456789012',
  },
  cvv: '123',
  number: '4111111111114242',
};
const safeCard = {
  id: cardId,
  cardholderName: 'Taylor Morgan',
  maskedNumber: '•••• •••• •••• 4242',
  lastFour: '4242',
  brand: CardBrand.VISA,
  cardType: CardType.DEBIT,
  expiryMonth: 8,
  expiryYear: 2029,
  status: CardStatus.ACTIVE,
  dailyLimit: '2500.00',
  onlineEnabled: true,
  contactlessEnabled: true,
  account: {
    id: 'account-1',
    nickname: 'Everyday Checking',
    accountType: 'CHECKING',
    currency: 'USD',
  },
};

describe('Cards API', () => {
  beforeEach(() => {
    mocks.cardFindMany.mockReset();
    mocks.cardFindFirst.mockReset();
    mocks.cardUpdateMany.mockReset();
    mocks.auditLogCreate.mockReset();
    mocks.transaction.mockReset();
    mocks.transaction.mockImplementation(
      (operation: (tx: typeof transactionClient) => Promise<unknown>) =>
        operation(transactionClient)
    );
  });

  it('requires authentication for listing and both mutations', async () => {
    const listResponse = await request(app).get('/api/v1/cards');
    const statusResponse = await request(app)
      .patch(`/api/v1/cards/${cardId}/status`)
      .send({ status: 'FROZEN' });
    const controlsResponse = await request(app)
      .patch(`/api/v1/cards/${cardId}/controls`)
      .send({ onlineEnabled: false });

    expect(listResponse.status).toBe(401);
    expect(statusResponse.status).toBe(401);
    expect(controlsResponse.status).toBe(401);
    expect(mocks.cardFindMany).not.toHaveBeenCalled();
    expect(mocks.cardUpdateMany).not.toHaveBeenCalled();
  });

  it('lists only the authenticated customer cards and omits sensitive card and account data', async () => {
    mocks.cardFindMany.mockResolvedValueOnce([cardRecord]);

    const response = await request(app)
      .get('/api/v1/cards?userId=another-user')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, data: [safeCard] });
    expect(response.body.data[0].number).toBeUndefined();
    expect(response.body.data[0].cvv).toBeUndefined();
    expect(response.body.data[0].account.accountNumber).toBeUndefined();
    expect(mocks.cardFindMany).toHaveBeenCalledWith({
      where: { account: { is: { userId: 'customer-1' } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      select: {
        id: true,
        cardholderName: true,
        maskedNumber: true,
        lastFour: true,
        brand: true,
        cardType: true,
        expiryMonth: true,
        expiryYear: true,
        status: true,
        dailyLimit: true,
        onlineEnabled: true,
        contactlessEnabled: true,
        account: {
          select: {
            id: true,
            nickname: true,
            accountType: true,
            currency: true,
          },
        },
      },
    });
  });

  it('freezes an active card and unfreezes a frozen card', async () => {
    mocks.cardUpdateMany.mockResolvedValue({ count: 1 });
    mocks.cardFindFirst
      .mockResolvedValueOnce({ ...cardRecord, status: CardStatus.FROZEN })
      .mockResolvedValueOnce({ ...cardRecord, status: CardStatus.ACTIVE });

    const frozen = await request(app)
      .patch(`/api/v1/cards/${cardId}/status`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'FROZEN' });
    const unfrozen = await request(app)
      .patch(`/api/v1/cards/${cardId}/status`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'ACTIVE' });

    expect(frozen.status).toBe(200);
    expect(frozen.body.data.status).toBe('FROZEN');
    expect(unfrozen.status).toBe(200);
    expect(unfrozen.body.data.status).toBe('ACTIVE');
    expect(mocks.cardUpdateMany).toHaveBeenNthCalledWith(1, {
      where: {
        id: cardId,
        account: { is: { userId: 'customer-1' } },
        status: { not: CardStatus.CANCELLED },
      },
      data: { status: 'FROZEN' },
    });
    expect(mocks.cardUpdateMany).toHaveBeenNthCalledWith(2, {
      where: {
        id: cardId,
        account: { is: { userId: 'customer-1' } },
        status: { not: CardStatus.CANCELLED },
      },
      data: { status: 'ACTIVE' },
    });
    expect(mocks.auditLogCreate).toHaveBeenCalledTimes(2);
  });

  it('does not reactivate a cancelled card', async () => {
    mocks.cardUpdateMany.mockResolvedValueOnce({ count: 0 });
    mocks.cardFindFirst.mockResolvedValueOnce({ status: CardStatus.CANCELLED });

    const response = await request(app)
      .patch(`/api/v1/cards/${cardId}/status`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'ACTIVE' });

    expect(response.status).toBe(409);
    expect(mocks.auditLogCreate).not.toHaveBeenCalled();
  });

  it('updates online, contactless, and daily-limit controls for an owned card', async () => {
    mocks.cardUpdateMany.mockResolvedValueOnce({ count: 1 });
    mocks.cardFindFirst.mockResolvedValueOnce({
      ...cardRecord,
      dailyLimit: new Prisma.Decimal('1250.50'),
      onlineEnabled: false,
      contactlessEnabled: false,
    });

    const response = await request(app)
      .patch(`/api/v1/cards/${cardId}/controls`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        dailyLimit: '1250.50',
        onlineEnabled: false,
        contactlessEnabled: false,
      });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      dailyLimit: '1250.50',
      onlineEnabled: false,
      contactlessEnabled: false,
    });
    expect(mocks.cardUpdateMany).toHaveBeenCalledWith({
      where: {
        id: cardId,
        account: { is: { userId: 'customer-1' } },
        status: { not: CardStatus.CANCELLED },
      },
      data: {
        dailyLimit: new Prisma.Decimal('1250.50'),
        onlineEnabled: false,
        contactlessEnabled: false,
      },
    });
    expect(mocks.auditLogCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: 'customer-1',
        action: 'CARD_CONTROLS_UPDATED',
        entityType: 'Card',
        entityId: cardId,
        metadata: {
          dailyLimit: '1250.50',
          onlineEnabled: false,
          contactlessEnabled: false,
        },
      }),
    });
  });

  it('rejects controls updates for cancelled cards without changing their settings', async () => {
    const cancelledCard = {
      ...cardRecord,
      status: CardStatus.CANCELLED,
      dailyLimit: new Prisma.Decimal('2500.00'),
      onlineEnabled: true,
      contactlessEnabled: true,
    };
    const originalSettings = {
      dailyLimit: cancelledCard.dailyLimit,
      onlineEnabled: cancelledCard.onlineEnabled,
      contactlessEnabled: cancelledCard.contactlessEnabled,
    };

    mocks.cardUpdateMany.mockImplementationOnce(
      async ({
        where,
        data,
      }: {
        where: {
          id: string;
          account: { is: { userId: string } };
          status?: { not: CardStatus };
        };
        data: {
          dailyLimit?: Prisma.Decimal;
          onlineEnabled?: boolean;
          contactlessEnabled?: boolean;
        };
      }) => {
        const statusAllowsUpdate =
          where.status?.not !== CardStatus.CANCELLED ||
          cancelledCard.status !== CardStatus.CANCELLED;
        if (
          where.id === cancelledCard.id &&
          where.account.is.userId === 'customer-1' &&
          statusAllowsUpdate
        ) {
          Object.assign(cancelledCard, data);
          return { count: 1 };
        }
        return { count: 0 };
      }
    );
    mocks.cardFindFirst.mockResolvedValueOnce({ status: cancelledCard.status });

    const response = await request(app)
      .patch(`/api/v1/cards/${cardId}/controls`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        dailyLimit: '1000.00',
        onlineEnabled: false,
        contactlessEnabled: false,
      });

    expect(response.status).toBe(409);
    expect(mocks.cardUpdateMany).toHaveBeenCalledWith({
      where: {
        id: cardId,
        account: { is: { userId: 'customer-1' } },
        status: { not: CardStatus.CANCELLED },
      },
      data: {
        dailyLimit: new Prisma.Decimal('1000.00'),
        onlineEnabled: false,
        contactlessEnabled: false,
      },
    });
    expect(cancelledCard.status).toBe(CardStatus.CANCELLED);
    expect({
      dailyLimit: cancelledCard.dailyLimit,
      onlineEnabled: cancelledCard.onlineEnabled,
      contactlessEnabled: cancelledCard.contactlessEnabled,
    }).toEqual(originalSettings);
    expect(mocks.auditLogCreate).not.toHaveBeenCalled();
  });

  it('returns 404 when a customer tries to modify a card they do not own', async () => {
    mocks.cardUpdateMany.mockResolvedValueOnce({ count: 0 });
    mocks.cardFindFirst.mockResolvedValueOnce(null);

    const response = await request(app)
      .patch(`/api/v1/cards/${cardId}/status`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'FROZEN' });

    expect(response.status).toBe(404);
    expect(mocks.cardUpdateMany).toHaveBeenCalledWith({
      where: {
        id: cardId,
        account: { is: { userId: 'customer-1' } },
        status: { not: CardStatus.CANCELLED },
      },
      data: { status: 'FROZEN' },
    });
    expect(mocks.auditLogCreate).not.toHaveBeenCalled();
  });

  it('rejects invalid card IDs, statuses, and control values before writing', async () => {
    const invalidId = await request(app)
      .patch('/api/v1/cards/not-a-uuid/status')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'FROZEN' });
    const invalidStatus = await request(app)
      .patch(`/api/v1/cards/${cardId}/status`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'CANCELLED' });
    const emptyControls = await request(app)
      .patch(`/api/v1/cards/${cardId}/controls`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({});
    const unknownControl = await request(app)
      .patch(`/api/v1/cards/${cardId}/controls`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ onlineEnabled: false, cardholderName: 'Changed' });
    const invalidLimits = await Promise.all(
      ['0', '-1', '1.999', '10000000000000.00', 25].map((dailyLimit) =>
        request(app)
          .patch(`/api/v1/cards/${cardId}/controls`)
          .set('Authorization', `Bearer ${accessToken}`)
          .send({ dailyLimit })
      )
    );

    expect(invalidId.status).toBe(400);
    expect(invalidStatus.status).toBe(400);
    expect(emptyControls.status).toBe(400);
    expect(unknownControl.status).toBe(400);
    expect(invalidLimits.every((response) => response.status === 400)).toBe(true);
    expect(mocks.cardUpdateMany).not.toHaveBeenCalled();
  });

  it('returns 404 for cards not found or not owned during control updates', async () => {
    mocks.cardUpdateMany.mockResolvedValueOnce({ count: 0 });

    const response = await request(app)
      .patch(`/api/v1/cards/${cardId}/controls`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ contactlessEnabled: false });

    expect(response.status).toBe(404);
    expect(mocks.auditLogCreate).not.toHaveBeenCalled();
  });

  it('documents all card endpoints with bearer authentication', async () => {
    const response = await request(app).get('/api/docs.json');

    expect(response.status).toBe(200);
    expect(response.body.paths['/v1/cards'].get.security).toEqual([{ bearerAuth: [] }]);
    expect(response.body.paths['/v1/cards/{cardId}/status'].patch.security).toEqual([
      { bearerAuth: [] },
    ]);
    expect(response.body.paths['/v1/cards/{cardId}/controls'].patch.security).toEqual([
      { bearerAuth: [] },
    ]);
  });
});
