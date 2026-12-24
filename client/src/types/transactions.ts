import type {
  DashboardTransactionCategory,
  DashboardTransactionDirection,
} from './dashboard';

export type TransactionDirection = DashboardTransactionDirection;
export type TransactionCategory = DashboardTransactionCategory;

export interface Transaction {
  id: string;
  accountId: string;
  accountNickname: string;
  maskedAccountNumber: string;
  currency: string;
  direction: TransactionDirection;
  category: TransactionCategory;
  amount: number;
  balanceAfter: number;
  description: string;
  counterpartyName: string;
  referenceNumber: string;
  occurredAt: string;
}

export interface TransactionsQuery {
  page?: number;
  limit?: number;
  accountId?: string;
  direction?: TransactionDirection;
  category?: TransactionCategory;
  fromDate?: string;
  toDate?: string;
  search?: string;
}

export interface TransactionPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface TransactionsPage {
  data: Transaction[];
  meta: TransactionPaginationMeta;
}
