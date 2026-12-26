import { CardStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import type { CardControlsInput, CardStatusInput } from './cards.validator';

const cardSelect = {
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
} satisfies Prisma.CardSelect;

type CardRecord = Prisma.CardGetPayload<{ select: typeof cardSelect }>;

function toCardResponse(card: CardRecord) {
  return {
    id: card.id,
    cardholderName: card.cardholderName,
    maskedNumber: card.maskedNumber,
    lastFour: card.lastFour,
    brand: card.brand,
    cardType: card.cardType,
    expiryMonth: card.expiryMonth,
    expiryYear: card.expiryYear,
    status: card.status,
    dailyLimit: card.dailyLimit.toFixed(2),
    onlineEnabled: card.onlineEnabled,
    contactlessEnabled: card.contactlessEnabled,
    account: {
      id: card.account.id,
      nickname: card.account.nickname,
      accountType: card.account.accountType,
      currency: card.account.currency,
    },
  };
}

export async function getCustomerCards(userId: string) {
  const cards = await prisma.card.findMany({
    where: { account: { is: { userId } } },
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    select: cardSelect,
  });

  return cards.map(toCardResponse);
}

export async function updateCustomerCardStatus(
  userId: string,
  cardId: string,
  input: CardStatusInput,
  ipAddress?: string
) {
  return prisma.$transaction(async (tx) => {
    const updated = await tx.card.updateMany({
      where: {
        id: cardId,
        account: { is: { userId } },
        status: { not: CardStatus.CANCELLED },
      },
      data: { status: input.status },
    });

    if (updated.count !== 1) {
      const ownedCard = await tx.card.findFirst({
        where: { id: cardId, account: { is: { userId } } },
        select: { status: true },
      });
      if (!ownedCard) {
        throw new AppError('Card not found.', 404);
      }
      throw new AppError('Cancelled cards cannot be updated.', 409);
    }

    const card = await tx.card.findFirst({
      where: { id: cardId, account: { is: { userId } } },
      select: cardSelect,
    });
    if (!card) {
      throw new AppError('Card not found.', 404);
    }

    await tx.auditLog.create({
      data: {
        actorId: userId,
        action: 'CARD_STATUS_UPDATED',
        entityType: 'Card',
        entityId: cardId,
        ipAddress,
        metadata: { status: input.status },
      },
    });

    return toCardResponse(card);
  });
}

export async function updateCustomerCardControls(
  userId: string,
  cardId: string,
  input: CardControlsInput,
  ipAddress?: string
) {
  return prisma.$transaction(async (tx) => {
    const updated = await tx.card.updateMany({
      where: {
        id: cardId,
        account: { is: { userId } },
        status: { not: CardStatus.CANCELLED },
      },
      data: input,
    });
    if (updated.count !== 1) {
      const ownedCard = await tx.card.findFirst({
        where: { id: cardId, account: { is: { userId } } },
        select: { status: true },
      });
      if (!ownedCard) {
        throw new AppError('Card not found.', 404);
      }
      throw new AppError('Cancelled cards cannot be updated.', 409);
    }

    const card = await tx.card.findFirst({
      where: { id: cardId, account: { is: { userId } } },
      select: cardSelect,
    });
    if (!card) {
      throw new AppError('Card not found.', 404);
    }

    await tx.auditLog.create({
      data: {
        actorId: userId,
        action: 'CARD_CONTROLS_UPDATED',
        entityType: 'Card',
        entityId: cardId,
        ipAddress,
        metadata: {
          ...(input.dailyLimit !== undefined && {
            dailyLimit: input.dailyLimit.toFixed(2),
          }),
          ...(input.onlineEnabled !== undefined && {
            onlineEnabled: input.onlineEnabled,
          }),
          ...(input.contactlessEnabled !== undefined && {
            contactlessEnabled: input.contactlessEnabled,
          }),
        },
      },
    });

    return toCardResponse(card);
  });
}
