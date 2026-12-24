import { Router } from 'express';
import { authenticate } from '../../middlewares/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { getAccountsHandler } from './accounts.controller';

const accountsRouter = Router();

/**
 * @openapi
 * /v1/accounts:
 *   get:
 *     summary: Get the authenticated customer's bank accounts
 *     tags: [Accounts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Authenticated customer's accounts
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [success, data]
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     required: [id, nickname, accountType, maskedNumber, currency, balance, dailyLimit, status, createdAt]
 *                     properties:
 *                       id: { type: string, format: uuid }
 *                       nickname: { type: string }
 *                       accountType: { type: string, enum: [CHECKING, SAVINGS, BUSINESS] }
 *                       maskedNumber: { type: string, example: "•••• 5811" }
 *                       currency: { type: string, example: "USD" }
 *                       balance: { type: number, format: double }
 *                       dailyLimit: { type: number, format: double }
 *                       status: { type: string, enum: [ACTIVE, FROZEN, CLOSED] }
 *                       createdAt: { type: string, format: date-time }
 *       401: { description: Authentication required }
 */
accountsRouter.get('/', authenticate, asyncHandler(getAccountsHandler));

export { accountsRouter };
