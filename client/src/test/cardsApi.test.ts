import { AxiosHeaders, type AxiosResponse } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getCards, updateCardControls, updateCardStatus } from '../api/cardsApi';
import { apiClient } from '../api/client';
import type { ApiSuccessResponse } from '../types/api';
import type { BankCard } from '../types/cards';

const card: BankCard = {
  id: 'card-1',
  cardholderName: 'Taylor Morgan',
  maskedNumber: '•••• •••• •••• 4242',
  lastFour: '4242',
  brand: 'VISA',
  cardType: 'DEBIT',
  expiryMonth: 8,
  expiryYear: 2029,
  status: 'ACTIVE',
  dailyLimit: '2500.00',
  onlineEnabled: true,
  contactlessEnabled: true,
  account: {
    id: 'account-1',
    nickname: 'Everyday Checking',
    accountType: 'CHECKING',
    currency: 'USD',
  },
};

function response<T>(data: T): AxiosResponse<T> {
  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('cards API', () => {
  it('gets cards from the success-envelope collection endpoint', async () => {
    const get = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValueOnce(response<ApiSuccessResponse<BankCard[]>>({
        success: true,
        data: [card],
      }));

    await expect(getCards()).resolves.toEqual([card]);
    expect(get).toHaveBeenCalledWith('/v1/cards');
  });

  it('patches an encoded card ID to update status', async () => {
    const patch = vi
      .spyOn(apiClient, 'patch')
      .mockResolvedValueOnce(response<ApiSuccessResponse<BankCard>>({
        success: true,
        data: { ...card, status: 'FROZEN' },
      }));

    await expect(updateCardStatus('card/one', 'FROZEN')).resolves.toMatchObject({
      id: 'card-1',
      status: 'FROZEN',
    });
    expect(patch).toHaveBeenCalledWith('/v1/cards/card%2Fone/status', {
      status: 'FROZEN',
    });
  });

  it('patches only the provided card controls', async () => {
    const patch = vi
      .spyOn(apiClient, 'patch')
      .mockResolvedValueOnce(response<ApiSuccessResponse<BankCard>>({
        success: true,
        data: { ...card, onlineEnabled: false },
      }));

    await expect(
      updateCardControls('card-1', { onlineEnabled: false })
    ).resolves.toMatchObject({ onlineEnabled: false });
    expect(patch).toHaveBeenCalledWith('/v1/cards/card-1/controls', {
      onlineEnabled: false,
    });
  });
});
