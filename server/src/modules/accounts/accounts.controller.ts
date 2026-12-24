import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import { getCustomerAccounts } from './accounts.service';

export async function getAccountsHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const accounts = await getCustomerAccounts(req.user.id);

  res.status(200).json({
    success: true,
    data: accounts,
  });
}
