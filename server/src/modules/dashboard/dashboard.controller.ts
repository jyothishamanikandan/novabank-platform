import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import { getCustomerDashboardSummary } from './dashboard.service';
import type { DashboardQueryInput } from './dashboard.validator';

export async function getDashboardSummaryHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const query = (res.locals.validated?.query ?? {}) as Partial<DashboardQueryInput>;
  const summary = await getCustomerDashboardSummary(req.user.id, {
    months: query.months,
    recentLimit: query.recentLimit,
  });

  res.status(200).json({
    success: true,
    data: summary,
  });
}
