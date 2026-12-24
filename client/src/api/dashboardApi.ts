import type { ApiSuccessResponse } from '../types/api';
import type { DashboardSummary, DashboardSummaryQuery } from '../types/dashboard';
import { apiClient } from './client';

export async function getDashboardSummary(
  params?: DashboardSummaryQuery
): Promise<DashboardSummary> {
  const res = await apiClient.get<ApiSuccessResponse<DashboardSummary>>(
    '/v1/dashboard/summary',
    { params }
  );
  return res.data.data;
}

export type {
  CashFlowPoint,
  DashboardAccount,
  DashboardAccountStatus,
  DashboardAccountType,
  DashboardCard,
  DashboardCardBrand,
  DashboardCardStatus,
  DashboardCardType,
  DashboardSummary,
  DashboardSummaryQuery,
  DashboardTotals,
  DashboardTransaction,
  DashboardTransactionCategory,
  DashboardTransactionDirection,
  SpendingBreakdownItem,
} from '../types/dashboard';
