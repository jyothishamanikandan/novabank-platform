import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import type { TransferBodyInput } from './transfers.validator';
import { createCustomerTransfer } from './transfers.service';

export async function createTransferHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const input = res.locals.validated?.body as TransferBodyInput;
  const result = await createCustomerTransfer(req.user.id, input);

  res.status(result.replayed ? 200 : 201).json({
    success: true,
    data: result.transfer,
  });
}
