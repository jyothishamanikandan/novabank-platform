import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

function toMoneyNumber(value: Prisma.Decimal): number {
  const amount = Number(value.toFixed(2));
  if (!Number.isFinite(amount)) {
    throw new AppError('Account amount could not be represented as a number.', 500);
  }
  return amount;
}

function maskAccountNumber(accountNumber: string): string {
  const visibleDigits = accountNumber.length > 4 ? accountNumber.slice(-4) : '••••';
  return `•••• ${visibleDigits}`;
}

export async function getCustomerAccounts(userId: string) {
  const accounts = await prisma.bankAccount.findMany({
    where: { userId },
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

  return accounts.map((account) => ({
    id: account.id,
    nickname: account.nickname,
    accountType: account.accountType,
    maskedNumber: maskAccountNumber(account.accountNumber),
    currency: account.currency,
    balance: toMoneyNumber(account.balance),
    dailyLimit: toMoneyNumber(account.dailyTransferLimit),
    status: account.status,
    createdAt: account.createdAt.toISOString(),
  }));
}
