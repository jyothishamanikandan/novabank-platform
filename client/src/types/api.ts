export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiPaginatedResponse<T> {
  success: true;
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  requestId?: string;
  errors?: Record<string, string[]>;
}

export interface HealthStatus {
  service: string;
  status: string;
  environment: string;
  simulationMode: boolean;
  timestamp: string;
}
