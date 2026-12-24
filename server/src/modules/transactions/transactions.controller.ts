import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import type { TransactionsQueryInput } from './transactions.validator';
import { getCustomerTransactions } from './transactions.service';

export async function getTransactionsHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const query = res.locals.validated?.query as TransactionsQueryInput;
  const result = await getCustomerTransactions(req.user.id, query);

  res.status(200).json({
    success: true,
    data: result.data,
    meta: result.meta,
  });
}
