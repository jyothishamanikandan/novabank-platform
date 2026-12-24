import { Router } from 'express';
import { authenticate } from '../../middlewares/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { getBeneficiariesHandler } from './beneficiaries.controller';

const beneficiariesRouter = Router();

/**
 * @openapi
 * /v1/beneficiaries:
 *   get:
 *     summary: Get the authenticated customer's beneficiaries
 *     description: Returns beneficiary details for transfer selection. Account numbers are masked and routing codes are omitted.
 *     tags: [Beneficiaries]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Customer beneficiaries }
 *       401: { description: Authentication required }
 */
beneficiariesRouter.get('/', authenticate, asyncHandler(getBeneficiariesHandler));

export { beneficiariesRouter };
