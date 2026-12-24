import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import { getCustomerBeneficiaries } from './beneficiaries.service';

export async function getBeneficiariesHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const beneficiaries = await getCustomerBeneficiaries(req.user.id);

  res.status(200).json({
    success: true,
    data: beneficiaries,
  });
}
