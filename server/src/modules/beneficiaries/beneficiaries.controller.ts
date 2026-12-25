import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import {
  createCustomerBeneficiary,
  deleteCustomerBeneficiary,
  getCustomerBeneficiaries,
  updateCustomerBeneficiary,
} from './beneficiaries.service';
import type {
  CreateBeneficiaryInput,
  UpdateBeneficiaryInput,
} from './beneficiaries.validator';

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

export async function createBeneficiaryHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const input = res.locals.validated?.body as CreateBeneficiaryInput;
  const beneficiary = await createCustomerBeneficiary(req.user.id, input);

  res.status(201).json({
    success: true,
    data: beneficiary,
  });
}

export async function updateBeneficiaryHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const input = res.locals.validated?.body as UpdateBeneficiaryInput;
  const { beneficiaryId } = res.locals.validated?.params as { beneficiaryId: string };
  const beneficiary = await updateCustomerBeneficiary(req.user.id, beneficiaryId, input);

  res.status(200).json({
    success: true,
    data: beneficiary,
  });
}

export async function deleteBeneficiaryHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const { beneficiaryId } = res.locals.validated?.params as { beneficiaryId: string };
  await deleteCustomerBeneficiary(req.user.id, beneficiaryId);

  res.status(204).send();
}
