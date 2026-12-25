import { Router } from 'express';
import { authenticate } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  createBeneficiaryHandler,
  deleteBeneficiaryHandler,
  getBeneficiariesHandler,
  updateBeneficiaryHandler,
} from './beneficiaries.controller';
import {
  beneficiaryIdParamsSchema,
  createBeneficiaryBodySchema,
  updateBeneficiaryBodySchema,
} from './beneficiaries.validator';

const beneficiariesRouter = Router();

/**
 * @openapi
 * /v1/beneficiaries:
 *   post:
 *     summary: Create a beneficiary for the authenticated customer
 *     tags: [Beneficiaries]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             additionalProperties: false
 *             required: [name, bankName, accountNumber]
 *             properties:
 *               name: { type: string, minLength: 1, maxLength: 120 }
 *               bankName: { type: string, minLength: 1, maxLength: 120 }
 *               accountNumber: { type: string, minLength: 1, maxLength: 128 }
 *               routingCode: { type: string, maxLength: 64 }
 *               nickname: { type: string, maxLength: 80 }
 *     responses:
 *       201: { description: Beneficiary created with a masked account number }
 *       400: { description: Invalid beneficiary details }
 *       401: { description: Authentication required }
 *       409: { description: A beneficiary with the same bank and account number already exists }
 *   get:
 *     summary: Get the authenticated customer's beneficiaries
 *     description: Returns beneficiary details for transfer selection. Account numbers are masked and routing codes are omitted.
 *     tags: [Beneficiaries]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Customer beneficiaries }
 *       401: { description: Authentication required }
 * /v1/beneficiaries/{beneficiaryId}:
 *   parameters:
 *     - in: path
 *       name: beneficiaryId
 *       required: true
 *       schema: { type: string, format: uuid }
 *   patch:
 *     summary: Update an owned beneficiary
 *     tags: [Beneficiaries]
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
 *               name: { type: string, minLength: 1, maxLength: 120 }
 *               bankName: { type: string, minLength: 1, maxLength: 120 }
 *               accountNumber: { type: string, minLength: 1, maxLength: 128 }
 *               routingCode: { type: string, maxLength: 64 }
 *               nickname: { type: string, maxLength: 80 }
 *     responses:
 *       200: { description: Updated beneficiary with a masked account number }
 *       400: { description: Invalid beneficiary details or ID }
 *       401: { description: Authentication required }
 *       404: { description: Beneficiary not found }
 *       409: { description: A beneficiary with the same bank and account number already exists }
 *   delete:
 *     summary: Delete an owned beneficiary
 *     tags: [Beneficiaries]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       204: { description: Beneficiary deleted }
 *       400: { description: Invalid beneficiary ID }
 *       401: { description: Authentication required }
 *       404: { description: Beneficiary not found }
 */
beneficiariesRouter.get('/', authenticate, asyncHandler(getBeneficiariesHandler));
beneficiariesRouter.post(
  '/',
  authenticate,
  validate({ body: createBeneficiaryBodySchema }),
  asyncHandler(createBeneficiaryHandler)
);
beneficiariesRouter.patch(
  '/:beneficiaryId',
  authenticate,
  validate({ params: beneficiaryIdParamsSchema, body: updateBeneficiaryBodySchema }),
  asyncHandler(updateBeneficiaryHandler)
);
beneficiariesRouter.delete(
  '/:beneficiaryId',
  authenticate,
  validate({ params: beneficiaryIdParamsSchema }),
  asyncHandler(deleteBeneficiaryHandler)
);

export { beneficiariesRouter };
