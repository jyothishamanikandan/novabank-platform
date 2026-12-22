import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

let accessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

const baseURL = import.meta.env.VITE_API_BASE_URL ?? '/api';

export const apiClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const SKIP_REFRESH_PATHS = ['/v1/auth/login', '/v1/auth/register', '/v1/auth/refresh', '/v1/auth/logout'];

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableConfig | undefined;
    const url = originalRequest?.url ?? '';

    const shouldAttemptRefresh =
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !SKIP_REFRESH_PATHS.some((path) => url.includes(path));

    if (!shouldAttemptRefresh) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = axios
          .post<{ success: true; data: { accessToken: string } }>(
            `${baseURL}/v1/auth/refresh`,
            {},
            { withCredentials: true }
          )
          .then((res) => {
            const newToken = res.data.data.accessToken;
            setAccessToken(newToken);
            return newToken;
          })
          .catch(() => {
            setAccessToken(null);
            return null;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      const freshToken = await refreshPromise;
      if (!freshToken) {
        return Promise.reject(error);
      }

      originalRequest.headers.Authorization = `Bearer ${freshToken}`;
      return apiClient(originalRequest);
    } catch {
      return Promise.reject(error);
    }
  }
);

export function extractApiErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string } | undefined;
    if (data?.message) {
      return data.message;
    }
    return error.message || fallback;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

export function extractFieldErrors(error: unknown): Record<string, string> {
  if (!axios.isAxiosError(error)) return {};
  const data = error.response?.data as { errors?: Record<string, string[]> } | undefined;
  if (!data?.errors) return {};
  const result: Record<string, string> = {};
  for (const [key, messages] of Object.entries(data.errors)) {
    if (Array.isArray(messages) && messages.length > 0) {
      result[key] = messages[0];
    }
  }
  return result;
}
