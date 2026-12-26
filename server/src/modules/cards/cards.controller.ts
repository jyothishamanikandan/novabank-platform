import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import {
  getCustomerCards,
  updateCustomerCardControls,
  updateCustomerCardStatus,
} from './cards.service';
import type { CardControlsInput, CardStatusInput } from './cards.validator';

export async function getCardsHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const cards = await getCustomerCards(req.user.id);

  res.status(200).json({
    success: true,
    data: cards,
  });
}

export async function updateCardStatusHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const input = res.locals.validated?.body as CardStatusInput;
  const { cardId } = res.locals.validated?.params as { cardId: string };
  const card = await updateCustomerCardStatus(req.user.id, cardId, input, req.ip);

  res.status(200).json({ success: true, data: card });
}

export async function updateCardControlsHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const input = res.locals.validated?.body as CardControlsInput;
  const { cardId } = res.locals.validated?.params as { cardId: string };
  const card = await updateCustomerCardControls(req.user.id, cardId, input, req.ip);

  res.status(200).json({ success: true, data: card });
}
