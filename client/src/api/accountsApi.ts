import type { ApiSuccessResponse } from '../types/api';
import type { CustomerAccount } from '../types/accounts';
import { apiClient } from './client';

export async function getAccounts(): Promise<CustomerAccount[]> {
  const response = await apiClient.get<ApiSuccessResponse<CustomerAccount[]>>('/v1/accounts');
  return response.data.data;
}

export type { CustomerAccount } from '../types/accounts';
