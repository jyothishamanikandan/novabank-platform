import type { ApiPaginatedResponse } from '../types/api';
import type { Transaction, TransactionsPage, TransactionsQuery } from '../types/transactions';
import { apiClient } from './client';

export async function getTransactions(params: TransactionsQuery): Promise<TransactionsPage> {
  const response = await apiClient.get<ApiPaginatedResponse<Transaction>>('/v1/transactions', {
    params,
  });

  return {
    data: response.data.data,
    meta: response.data.meta,
  };
}

export type { Transaction, TransactionsPage, TransactionsQuery } from '../types/transactions';
