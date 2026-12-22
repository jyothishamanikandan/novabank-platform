import { Router } from 'express';
import { authenticate } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { getDashboardSummaryHandler } from './dashboard.controller';
import { dashboardQuerySchema } from './dashboard.validator';

const dashboardRouter = Router();

/**
 * @openapi
 * /v1/dashboard/summary:
 *   get:
 *     summary: Get authenticated customer's dashboard summary
 *     description: Returns only the authenticated customer's accounts, cards, balances, recent transactions, monthly cash flow series, and spending breakdown.
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: months
 *         schema: { type: integer, minimum: 1, maximum: 12, default: 6 }
 *         description: Number of months to include in the cash-flow chart
 *       - in: query
 *         name: recentLimit
 *         schema: { type: integer, minimum: 1, maximum: 50, default: 10 }
 *         description: Maximum number of recent transactions to return
 *     responses:
 *       200: { description: Customer dashboard summary }
 *       401: { description: Authentication required }
 */
dashboardRouter.get(
  '/summary',
  authenticate,
  validate({ query: dashboardQuerySchema }),
  asyncHandler(getDashboardSummaryHandler)
);

export { dashboardRouter };
