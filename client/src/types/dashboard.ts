export type DashboardAccountType = 'CHECKING' | 'SAVINGS' | 'BUSINESS';
export type DashboardAccountStatus = 'ACTIVE' | 'FROZEN' | 'CLOSED';
export type DashboardCardBrand = 'VISA' | 'MASTERCARD';
export type DashboardCardType = 'DEBIT' | 'VIRTUAL';
export type DashboardCardStatus = 'ACTIVE' | 'FROZEN';
export type DashboardTransactionDirection = 'DEBIT' | 'CREDIT';
export type DashboardTransactionCategory =
  | 'TRANSFER'
  | 'DEPOSIT'
  | 'PAYMENT'
  | 'CARD'
  | 'FEE'
  | 'ADJUSTMENT';

export interface DashboardSummary {
  totals: DashboardTotals;
  accounts: DashboardAccount[];
  cards: DashboardCard[];
  recentTransactions: DashboardTransaction[];
  cashFlowSeries: CashFlowPoint[];
  spendingBreakdown: SpendingBreakdownItem[];
  generatedAt: string;
}

export interface DashboardTotals {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  netCashFlow: number;
  activeAccountsCount: number;
  activeCardsCount: number;
  currency: string;
}

export interface DashboardAccount {
  id: string;
  nickname: string;
  accountType: DashboardAccountType;
  maskedNumber: string;
  currency: string;
  balance: number;
  dailyLimit: number;
  status: DashboardAccountStatus;
}

export interface DashboardCard {
  id: string;
  accountId: string;
  cardholderName: string;
  maskedNumber: string;
  lastFour: string;
  brand: DashboardCardBrand;
  cardType: DashboardCardType;
  expiry: string;
  status: DashboardCardStatus;
  dailyLimit: number;
  onlineEnabled: boolean;
  contactlessEnabled: boolean;
  variant: 'navy' | 'gold';
}

export interface DashboardTransaction {
  id: string;
  accountId: string;
  account: string;
  direction: DashboardTransactionDirection;
  category: DashboardTransactionCategory;
  amount: number;
  balanceAfter: number;
  description: string;
  counterparty: string;
  reference: string;
  date: string;
  status: 'Completed';
}

export interface CashFlowPoint {
  month: string;
  income: number;
  expenses: number;
}

export interface SpendingBreakdownItem {
  category: DashboardTransactionCategory;
  name: string;
  value: number;
  color: string;
}

export interface DashboardSummaryQuery {
  months?: number;
  recentLimit?: number;
}
