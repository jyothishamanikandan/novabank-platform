import { Router } from 'express';
import { authenticate } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  getCardsHandler,
  updateCardControlsHandler,
  updateCardStatusHandler,
} from './cards.controller';
import {
  cardControlsBodySchema,
  cardIdParamsSchema,
  cardStatusBodySchema,
} from './cards.validator';

const cardsRouter = Router();

/**
 * @openapi
 * /v1/cards:
 *   get:
 *     summary: List the authenticated customer's cards
 *     description: Returns card and safe account display details. Full card and account numbers and CVV are never returned.
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Customer cards with masked card numbers }
 *       401: { description: Authentication required }
 * /v1/cards/{cardId}/status:
 *   parameters:
 *     - in: path
 *       name: cardId
 *       required: true
 *       schema: { type: string, format: uuid }
 *   patch:
 *     summary: Freeze or unfreeze an owned card
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             additionalProperties: false
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [ACTIVE, FROZEN] }
 *     responses:
 *       200: { description: Card status updated }
 *       400: { description: Invalid card ID or status }
 *       401: { description: Authentication required }
 *       404: { description: Card not found }
 *       409: { description: Cancelled cards cannot be updated }
 * /v1/cards/{cardId}/controls:
 *   parameters:
 *     - in: path
 *       name: cardId
 *       required: true
 *       schema: { type: string, format: uuid }
 *   patch:
 *     summary: Update an owned card's spending and payment controls
 *     description: Updates one or more of dailyLimit, onlineEnabled, and contactlessEnabled.
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             additionalProperties: false
 *             minProperties: 1
 *             properties:
 *               dailyLimit: { type: string, pattern: '^[0-9]{1,13}(\\.[0-9]{1,2})?$', example: '2500.00' }
 *               onlineEnabled: { type: boolean }
 *               contactlessEnabled: { type: boolean }
 *     responses:
 *       200: { description: Card controls updated }
 *       400: { description: Invalid card ID or controls }
 *       401: { description: Authentication required }
 *       404: { description: Card not found }
 */
cardsRouter.get('/', authenticate, asyncHandler(getCardsHandler));
cardsRouter.patch(
  '/:cardId/status',
  authenticate,
  validate({ params: cardIdParamsSchema, body: cardStatusBodySchema }),
  asyncHandler(updateCardStatusHandler)
);
cardsRouter.patch(
  '/:cardId/controls',
  authenticate,
  validate({ params: cardIdParamsSchema, body: cardControlsBodySchema }),
  asyncHandler(updateCardControlsHandler)
);

export { cardsRouter };
