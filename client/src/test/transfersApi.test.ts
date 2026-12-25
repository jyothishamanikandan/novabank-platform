import { AxiosHeaders, type AxiosResponse } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import { createTransfer } from '../api/transfersApi';
import type { ApiSuccessResponse } from '../types/api';
import type { CreateTransferInput, Transfer } from '../types/transfers';

const transfer: Transfer = {
  id: 'transfer-1',
  referenceNumber: 'TRF-20261225-0001',
  transferType: 'INTERNAL',
  status: 'COMPLETED',
  amount: '12.50',
  currency: 'USD',
  description: 'Move funds',
  createdAt: '2026-12-25T12:00:00.000Z',
  fromAccount: {
    id: '00000000-0000-4000-8000-000000000001',
    nickname: 'Everyday Checking',
    maskedNumber: '•••• 5811',
  },
  toAccount: {
    id: '00000000-0000-4000-8000-000000000002',
    nickname: 'Travel Savings',
    maskedNumber: '•••• 4912',
  },
  beneficiary: null,
  transactions: [
    {
      id: 'transaction-1',
      accountId: '00000000-0000-4000-8000-000000000001',
      direction: 'DEBIT',
      amount: '12.50',
      balanceAfter: '987.50',
      referenceNumber: 'TRF-20261225-0001',
      occurredAt: '2026-12-25T12:00:00.000Z',
    },
  ],
};

function response<T>(data: T): AxiosResponse<T> {
  return {
    data,
    status: 201,
    statusText: 'Created',
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('transfers API', () => {
  it('posts the exact internal transfer contract and unwraps its response envelope', async () => {
    const input: CreateTransferInput = {
      idempotencyKey: 'transfer-key-0001',
      fromAccountId: '00000000-0000-4000-8000-000000000001',
      toAccountId: '00000000-0000-4000-8000-000000000002',
      amount: '12.50',
      description: 'Move funds',
      transferType: 'INTERNAL',
    };
    const post = vi.spyOn(apiClient, 'post').mockResolvedValueOnce(
      response<ApiSuccessResponse<Transfer>>({ success: true, data: transfer })
    );

    await expect(createTransfer(input)).resolves.toEqual(transfer);
    expect(post).toHaveBeenCalledWith('/v1/transfers', input);
  });
});
