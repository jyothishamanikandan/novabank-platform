import type { ApiSuccessResponse } from '../types/api';
import type { AuthSessionResponse, AuthUser, LoginPayload, RegisterPayload } from '../types/auth';
import { apiClient } from './client';

export async function registerRequest(payload: RegisterPayload): Promise<AuthSessionResponse> {
  const res = await apiClient.post<ApiSuccessResponse<AuthSessionResponse>>(
    '/v1/auth/register',
    payload
  );
  return res.data.data;
}

export async function loginRequest(payload: LoginPayload): Promise<AuthSessionResponse> {
  const res = await apiClient.post<ApiSuccessResponse<AuthSessionResponse>>(
    '/v1/auth/login',
    payload
  );
  return res.data.data;
}

export async function refreshRequest(): Promise<AuthSessionResponse> {
  const res = await apiClient.post<ApiSuccessResponse<AuthSessionResponse>>('/v1/auth/refresh');
  return res.data.data;
}

export async function logoutRequest(): Promise<void> {
  await apiClient.post('/v1/auth/logout');
}

export async function getMeRequest(): Promise<AuthUser> {
  const res = await apiClient.get<ApiSuccessResponse<{ user: AuthUser }>>('/v1/auth/me');
  return res.data.data.user;
}
