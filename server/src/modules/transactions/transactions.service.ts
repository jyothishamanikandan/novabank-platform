import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { buildPaginationMeta, normalizePagination } from '../../utils/pagination';
import type { TransactionsQueryInput } from './transactions.validator';

function toMoneyNumber(value: Prisma.Decimal): number {
  const amount = Number(value.toFixed(2));
  if (!Number.isFinite(amount)) {
    throw new AppError('Transaction amount could not be represented as a number.', 500);
  }
  return amount;
}

function maskAccountNumber(accountNumber: string): string {
  const visibleDigits = accountNumber.length > 4 ? accountNumber.slice(-4) : '••••';
  return `•••• ${visibleDigits}`;
}

export async function getCustomerTransactions(
  userId: string,
  query: TransactionsQueryInput
) {
  if (query.accountId) {
    const account = await prisma.bankAccount.findFirst({
      where: { id: query.accountId, userId },
      select: { id: true },
    });

    if (!account) {
      throw new AppError('Account not found.', 404);
    }
  }

  const pagination = normalizePagination(query.page, query.limit, 100);
  const where: Prisma.TransactionWhereInput = {
    account: { is: { userId } },
    ...(query.accountId ? { accountId: query.accountId } : {}),
    ...(query.direction ? { direction: query.direction } : {}),
    ...(query.category ? { category: query.category } : {}),
    ...(query.fromDate || query.toDate
      ? {
          occurredAt: {
            ...(query.fromDate ? { gte: query.fromDate } : {}),
            ...(query.toDate ? { lte: query.toDate } : {}),
          },
        }
      : {}),
    ...(query.search
      ? {
          OR: [
            { description: { contains: query.search, mode: 'insensitive' } },
            { counterpartyName: { contains: query.search, mode: 'insensitive' } },
            { referenceNumber: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
      skip: pagination.skip,
      take: pagination.take,
      select: {
        id: true,
        accountId: true,
        direction: true,
        category: true,
        amount: true,
        balanceAfter: true,
        description: true,
        counterpartyName: true,
        referenceNumber: true,
        occurredAt: true,
        account: {
          select: {
            nickname: true,
            accountNumber: true,
            currency: true,
          },
        },
      },
    }),
    prisma.transaction.count({ where }),
  ]);

  return {
    data: transactions.map((transaction) => ({
      id: transaction.id,
      accountId: transaction.accountId,
      accountNickname: transaction.account.nickname,
      maskedAccountNumber: maskAccountNumber(transaction.account.accountNumber),
      currency: transaction.account.currency,
      direction: transaction.direction,
      category: transaction.category,
      amount: toMoneyNumber(transaction.amount),
      balanceAfter: toMoneyNumber(transaction.balanceAfter),
      description: transaction.description,
      counterpartyName: transaction.counterpartyName,
      referenceNumber: transaction.referenceNumber,
      occurredAt: transaction.occurredAt.toISOString(),
    })),
    meta: buildPaginationMeta(total, pagination.page, pagination.limit),
  };
}
