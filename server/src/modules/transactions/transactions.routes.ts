import { Router } from 'express';
import { authenticate } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { getTransactionsHandler } from './transactions.controller';
import { transactionsQuerySchema } from './transactions.validator';

const transactionsRouter = Router();

/**
 * @openapi
 * /v1/transactions:
 *   get:
 *     summary: Get the authenticated customer's transactions
 *     description: Returns paginated ledger transactions belonging only to accounts owned by the authenticated customer.
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 10 }
 *       - in: query
 *         name: accountId
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: direction
 *         schema: { type: string, enum: [DEBIT, CREDIT] }
 *       - in: query
 *         name: category
 *         schema: { type: string, enum: [TRANSFER, DEPOSIT, PAYMENT, CARD, FEE, ADJUSTMENT] }
 *       - in: query
 *         name: fromDate
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: toDate
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: search
 *         schema: { type: string, maxLength: 100 }
 *         description: Case-insensitive search across description, counterparty name, and reference number
 *     responses:
 *       200: { description: Paginated customer transactions }
 *       400: { description: Invalid query parameters }
 *       401: { description: Authentication required }
 *       404: { description: Account not found for the authenticated customer }
 */
transactionsRouter.get(
  '/',
  authenticate,
  validate({ query: transactionsQuerySchema }),
  asyncHandler(getTransactionsHandler)
);

export { transactionsRouter };
