import { TransactionCategory, TransactionDirection } from '@prisma/client';
import { z } from 'zod';

const dateTimeQuery = z
  .string()
  .datetime({ offset: true })
  .transform((value) => new Date(value));

export const transactionsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    accountId: z.string().uuid().optional(),
    direction: z.nativeEnum(TransactionDirection).optional(),
    category: z.nativeEnum(TransactionCategory).optional(),
    fromDate: dateTimeQuery.optional(),
    toDate: dateTimeQuery.optional(),
    search: z.string().trim().max(100).optional().transform((value) => value || undefined),
  })
  .refine(
    ({ fromDate, toDate }) => !fromDate || !toDate || fromDate <= toDate,
    {
      path: ['toDate'],
      message: 'toDate must be on or after fromDate.',
    }
  );

export type TransactionsQueryInput = z.infer<typeof transactionsQuerySchema>;
