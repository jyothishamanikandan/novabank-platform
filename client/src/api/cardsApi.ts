import type { ApiSuccessResponse } from '../types/api';
import type {
  BankCard,
  UpdateCardControlsInput,
  UpdatableCardStatus,
} from '../types/cards';
import { apiClient } from './client';

export async function getCards(): Promise<BankCard[]> {
  const response = await apiClient.get<ApiSuccessResponse<BankCard[]>>('/v1/cards');
  return response.data.data;
}

export async function updateCardStatus(
  cardId: string,
  status: UpdatableCardStatus
): Promise<BankCard> {
  const response = await apiClient.patch<ApiSuccessResponse<BankCard>>(
    `/v1/cards/${encodeURIComponent(cardId)}/status`,
    { status }
  );
  return response.data.data;
}

export async function updateCardControls(
  cardId: string,
  input: UpdateCardControlsInput
): Promise<BankCard> {
  const response = await apiClient.patch<ApiSuccessResponse<BankCard>>(
    `/v1/cards/${encodeURIComponent(cardId)}/controls`,
    input
  );
  return response.data.data;
}

export type { BankCard, UpdateCardControlsInput, UpdatableCardStatus } from '../types/cards';
