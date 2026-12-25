import type { ApiSuccessResponse } from '../types/api';
import type { CreateTransferInput, Transfer } from '../types/transfers';
import { apiClient } from './client';

export async function createTransfer(input: CreateTransferInput): Promise<Transfer> {
  const response = await apiClient.post<ApiSuccessResponse<Transfer>>(
    '/v1/transfers',
    input
  );
  return response.data.data;
}

export type { CreateTransferInput, Transfer, TransferType } from '../types/transfers';
