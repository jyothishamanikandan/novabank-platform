import type { ApiSuccessResponse } from '../types/api';
import type {
  Beneficiary,
  CreateBeneficiaryInput,
  UpdateBeneficiaryInput,
} from '../types/beneficiaries';
import { apiClient } from './client';

export async function getBeneficiaries(): Promise<Beneficiary[]> {
  const response =
    await apiClient.get<ApiSuccessResponse<Beneficiary[]>>('/v1/beneficiaries');
  return response.data.data;
}

export async function createBeneficiary(
  input: CreateBeneficiaryInput
): Promise<Beneficiary> {
  const response = await apiClient.post<ApiSuccessResponse<Beneficiary>>(
    '/v1/beneficiaries',
    input
  );
  return response.data.data;
}

export async function updateBeneficiary(
  id: string,
  input: UpdateBeneficiaryInput
): Promise<Beneficiary> {
  const response = await apiClient.patch<ApiSuccessResponse<Beneficiary>>(
    `/v1/beneficiaries/${encodeURIComponent(id)}`,
    input
  );
  return response.data.data;
}

export async function deleteBeneficiary(id: string): Promise<void> {
  await apiClient.delete<void>(`/v1/beneficiaries/${encodeURIComponent(id)}`);
}

export type { Beneficiary, CreateBeneficiaryInput, UpdateBeneficiaryInput } from '../types/beneficiaries';
