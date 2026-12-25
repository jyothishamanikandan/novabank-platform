import { AxiosHeaders, type AxiosResponse } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createBeneficiary,
  deleteBeneficiary,
  getBeneficiaries,
  updateBeneficiary,
} from '../api/beneficiariesApi';
import { apiClient } from '../api/client';
import type { ApiSuccessResponse } from '../types/api';
import type {
  Beneficiary,
  CreateBeneficiaryInput,
} from '../types/beneficiaries';

const beneficiary: Beneficiary = {
  id: 'beneficiary-1',
  name: 'Taylor Morgan',
  bankName: 'Northstar Bank',
  nickname: 'Rent',
  maskedAccountNumber: '•••• 1012',
};

function response<T>(data: T, status = 200): AxiosResponse<T> {
  return {
    data,
    status,
    statusText: 'OK',
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('beneficiaries API', () => {
  it('gets beneficiary data from the existing success envelope', async () => {
    const get = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValueOnce(response<ApiSuccessResponse<Beneficiary[]>>({
        success: true,
        data: [beneficiary],
      }));

    await expect(getBeneficiaries()).resolves.toEqual([beneficiary]);
    expect(get).toHaveBeenCalledWith('/v1/beneficiaries');
  });

  it('posts beneficiary input to the collection endpoint', async () => {
    const input: CreateBeneficiaryInput = {
      name: 'Taylor Morgan',
      bankName: 'Northstar Bank',
      accountNumber: '987654321012',
      routingCode: '021000021',
      nickname: 'Rent',
    };
    const post = vi
      .spyOn(apiClient, 'post')
      .mockResolvedValueOnce(response<ApiSuccessResponse<Beneficiary>>({
        success: true,
        data: beneficiary,
      }, 201));

    await expect(createBeneficiary(input)).resolves.toEqual(beneficiary);
    expect(post).toHaveBeenCalledWith('/v1/beneficiaries', input);
  });

  it('patches an encoded beneficiary ID and returns the success-envelope data', async () => {
    const patch = vi
      .spyOn(apiClient, 'patch')
      .mockResolvedValueOnce(response<ApiSuccessResponse<Beneficiary>>({
        success: true,
        data: beneficiary,
      }));

    await expect(updateBeneficiary('beneficiary/one', { nickname: 'Utilities' }))
      .resolves.toEqual(beneficiary);
    expect(patch).toHaveBeenCalledWith('/v1/beneficiaries/beneficiary%2Fone', {
      nickname: 'Utilities',
    });
  });

  it('deletes an encoded beneficiary ID', async () => {
    const remove = vi.spyOn(apiClient, 'delete').mockResolvedValueOnce(response<void>(undefined, 204));

    await expect(deleteBeneficiary('beneficiary/one')).resolves.toBeUndefined();
    expect(remove).toHaveBeenCalledWith('/v1/beneficiaries/beneficiary%2Fone');
  });
});
