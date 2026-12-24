import { Router } from 'express';
import { authenticate } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { createTransferHandler } from './transfers.controller';
import { transferBodySchema } from './transfers.validator';

const transfersRouter = Router();

/**
 * @openapi
 * /v1/transfers:
 *   post:
 *     summary: Create an authenticated customer's transfer
 *     description: Creates an internal own-account transfer or a simulated external transfer to an owned beneficiary atomically.
 *     tags: [Transfers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             oneOf:
 *               - type: object
 *                 required: [idempotencyKey, fromAccountId, amount, description, transferType, toAccountId]
 *                 properties:
 *                   idempotencyKey: { type: string, minLength: 8, maxLength: 128 }
 *                   fromAccountId: { type: string, format: uuid }
 *                   toAccountId: { type: string, format: uuid }
 *                   amount: { type: string, pattern: '^[0-9]{1,13}(\\.[0-9]{1,2})?$' }
 *                   description: { type: string, minLength: 1, maxLength: 255 }
 *                   transferType: { type: string, enum: [INTERNAL] }
 *               - type: object
 *                 required: [idempotencyKey, fromAccountId, amount, description, transferType, beneficiaryId]
 *                 properties:
 *                   idempotencyKey: { type: string, minLength: 8, maxLength: 128 }
 *                   fromAccountId: { type: string, format: uuid }
 *                   beneficiaryId: { type: string, format: uuid }
 *                   amount: { type: string, pattern: '^[0-9]{1,13}(\\.[0-9]{1,2})?$' }
 *                   description: { type: string, minLength: 1, maxLength: 255 }
 *                   transferType: { type: string, enum: [EXTERNAL_SIM] }
 *     responses:
 *       201: { description: Transfer completed }
 *       200: { description: Idempotent replay of a completed transfer }
 *       400: { description: Invalid transfer request }
 *       401: { description: Authentication required }
 *       404: { description: Account or beneficiary not found for the authenticated customer }
 *       409: { description: Insufficient funds, daily limit exceeded, or idempotency conflict }
 */
transfersRouter.post(
  '/',
  authenticate,
  validate({ body: transferBodySchema }),
  asyncHandler(createTransferHandler)
);

export { transfersRouter };
