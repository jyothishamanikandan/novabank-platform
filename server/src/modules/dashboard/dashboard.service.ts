import {
  AccountStatus,
  CardStatus,
  Prisma,
  TransactionCategory,
  TransactionDirection,
} from '@prisma/client';
import { prisma } from '../../config/prisma';

const CATEGORY_META: Record<TransactionCategory, { label: string; color: string }> = {
  TRANSFER: { label: 'Transfers', color: '#C9A24B' },
  PAYMENT: { label: 'Bills & Payments', color: '#102B52' },
  CARD: { label: 'Card Spending', color: '#2F558A' },
  FEE: { label: 'Fees', color: '#647C9E' },
  ADJUSTMENT: { label: 'Adjustments', color: '#94A3B8' },
  DEPOSIT: { label: 'Deposits', color: '#15803D' },
};

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function toMoneyNumber(value: Prisma.Decimal | string | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : 0;
}

function maskAccountNumber(accountNumber: string): string {
  const tail = accountNumber.slice(-4);
  return `•••• ${tail}`;
}

function getMonthKey(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export interface DashboardSummaryOptions {
  months?: number;
  recentLimit?: number;
}

export async function getCustomerDashboardSummary(
  userId: string,
  options: DashboardSummaryOptions = {}
) {
  const months = Math.min(12, Math.max(1, options.months ?? 6));
  const recentLimit = Math.min(50, Math.max(1, options.recentLimit ?? 10));

  const now = new Date();
  const currentMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const rangeStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1));

  // Strictly scope all queries to the authenticated customer's userId
  const accounts = await prisma.bankAccount.findMany({
    where: { userId },
    orderBy: [{ createdAt: 'asc' }],
    select: {
      id: true,
      accountNumber: true,
      accountType: true,
      nickname: true,
      currency: true,
      balance: true,
      dailyTransferLimit: true,
      status: true,
      createdAt: true,
    },
  });

  const accountIds = accounts.map((acc) => acc.id);
  const accountNicknameMap = new Map(accounts.map((acc) => [acc.id, acc.nickname]));

  if (accountIds.length === 0) {
    const emptySeries = Array.from({ length: months }).map((_, idx) => {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1 - idx), 1));
      return { month: MONTH_LABELS[d.getUTCMonth()], income: 0, expenses: 0 };
    });

    return {
      totals: {
        totalBalance: 0,
        monthlyIncome: 0,
        monthlyExpenses: 0,
        netCashFlow: 0,
        activeAccountsCount: 0,
        activeCardsCount: 0,
        currency: 'USD',
      },
      accounts: [],
      cards: [],
      recentTransactions: [],
      cashFlowSeries: emptySeries,
      spendingBreakdown: [],
      generatedAt: now.toISOString(),
    };
  }

  const [cards, recentTransactions, rangeTransactions] = await Promise.all([
    prisma.card.findMany({
      where: {
        accountId: { in: accountIds },
        status: { not: CardStatus.CANCELLED },
      },
      orderBy: [{ createdAt: 'asc' }],
      select: {
        id: true,
        accountId: true,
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
      },
    }),
    prisma.transaction.findMany({
      where: {
        accountId: { in: accountIds },
      },
      orderBy: [{ occurredAt: 'desc' }],
      take: recentLimit,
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
      },
    }),
    prisma.transaction.findMany({
      where: {
        accountId: { in: accountIds },
        occurredAt: { gte: rangeStart },
      },
      select: {
        direction: true,
        category: true,
        amount: true,
        occurredAt: true,
      },
    }),
  ]);

  const totalBalance = accounts
    .filter((acc) => acc.status !== AccountStatus.CLOSED)
    .reduce((sum, acc) => sum + toMoneyNumber(acc.balance), 0);

  const activeAccountsCount = accounts.filter((acc) => acc.status === AccountStatus.ACTIVE).length;
  const activeCardsCount = cards.filter((card) => card.status === CardStatus.ACTIVE).length;

  // Build chronological monthly buckets initialized to 0
  const bucketOrder: string[] = [];
  const buckets = new Map<string, { month: string; income: number; expenses: number }>();
  for (let i = 0; i < months; i += 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1 - i), 1));
    const key = getMonthKey(d);
    bucketOrder.push(key);
    buckets.set(key, {
      month: MONTH_LABELS[d.getUTCMonth()],
      income: 0,
      expenses: 0,
    });
  }

  let monthlyIncome = 0;
  let monthlyExpenses = 0;
  const spendingByCategory = new Map<TransactionCategory, number>();

  for (const tx of rangeTransactions) {
    const amount = toMoneyNumber(tx.amount);
    const occurred = tx.occurredAt instanceof Date ? tx.occurredAt : new Date(tx.occurredAt);
    const bucket = buckets.get(getMonthKey(occurred));

    if (bucket) {
      if (tx.direction === TransactionDirection.CREDIT) {
        bucket.income = Math.round((bucket.income + amount) * 100) / 100;
      } else {
        bucket.expenses = Math.round((bucket.expenses + amount) * 100) / 100;
      }
    }

    if (occurred >= currentMonthStart) {
      if (tx.direction === TransactionDirection.CREDIT) {
        monthlyIncome = Math.round((monthlyIncome + amount) * 100) / 100;
      } else {
        monthlyExpenses = Math.round((monthlyExpenses + amount) * 100) / 100;
        const prev = spendingByCategory.get(tx.category) ?? 0;
        spendingByCategory.set(tx.category, Math.round((prev + amount) * 100) / 100);
      }
    }
  }

  const spendingBreakdown = Array.from(spendingByCategory.entries())
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([category, value]) => ({
      category,
      name: CATEGORY_META[category]?.label ?? category,
      value,
      color: CATEGORY_META[category]?.color ?? '#647C9E',
    }));

  return {
    totals: {
      totalBalance: Math.round(totalBalance * 100) / 100,
      monthlyIncome,
      monthlyExpenses,
      netCashFlow: Math.round((monthlyIncome - monthlyExpenses) * 100) / 100,
      activeAccountsCount,
      activeCardsCount,
      currency: accounts[0]?.currency ?? 'USD',
    },
    accounts: accounts.map((acc) => ({
      id: acc.id,
      nickname: acc.nickname,
      accountType: acc.accountType,
      maskedNumber: maskAccountNumber(acc.accountNumber),
      currency: acc.currency,
      balance: toMoneyNumber(acc.balance),
      dailyLimit: toMoneyNumber(acc.dailyTransferLimit),
      status: acc.status,
    })),
    cards: cards.map((card, index) => ({
      id: card.id,
      accountId: card.accountId,
      cardholderName: card.cardholderName,
      maskedNumber: card.maskedNumber,
      lastFour: card.lastFour,
      brand: card.brand,
      cardType: card.cardType,
      expiry: `${String(card.expiryMonth).padStart(2, '0')}/${String(card.expiryYear).slice(-2)}`,
      status: card.status,
      dailyLimit: toMoneyNumber(card.dailyLimit),
      onlineEnabled: card.onlineEnabled,
      contactlessEnabled: card.contactlessEnabled,
      variant: index % 2 === 0 ? 'navy' : 'gold',
    })),
    recentTransactions: recentTransactions.map((tx) => ({
      id: tx.id,
      accountId: tx.accountId,
      account: accountNicknameMap.get(tx.accountId) ?? 'Account',
      direction: tx.direction,
      category: tx.category,
      amount: toMoneyNumber(tx.amount),
      balanceAfter: toMoneyNumber(tx.balanceAfter),
      description: tx.description,
      counterparty: tx.counterpartyName,
      reference: tx.referenceNumber,
      date: tx.occurredAt instanceof Date ? tx.occurredAt.toISOString() : String(tx.occurredAt),
      status: 'Completed',
    })),
    cashFlowSeries: bucketOrder.map((key) => buckets.get(key)!),
    spendingBreakdown,
    generatedAt: now.toISOString(),
  };
}
