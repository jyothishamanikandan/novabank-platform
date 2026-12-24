import { Prisma, TransferType } from '@prisma/client';
import { z } from 'zod';

const amountSchema = z
  .string()
  .regex(/^\d{1,13}(?:\.\d{1,2})?$/, 'Amount must be a decimal with at most two fractional digits.')
  .transform((value) => new Prisma.Decimal(value))
  .refine((amount) => amount.gt(0), 'Amount must be greater than zero.');

const commonFields = {
  idempotencyKey: z.string().trim().min(8).max(128),
  fromAccountId: z.string().uuid(),
  amount: amountSchema,
  description: z.string().trim().min(1).max(255),
};

export const transferBodySchema = z.discriminatedUnion('transferType', [
  z
    .object({
      ...commonFields,
      transferType: z.literal(TransferType.INTERNAL),
      toAccountId: z.string().uuid(),
      beneficiaryId: z.never().optional(),
    })
    .strict(),
  z
    .object({
      ...commonFields,
      transferType: z.literal(TransferType.EXTERNAL_SIM),
      beneficiaryId: z.string().uuid(),
      toAccountId: z.never().optional(),
    })
    .strict(),
]);

export type TransferBodyInput = z.infer<typeof transferBodySchema>;
