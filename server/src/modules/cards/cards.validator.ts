import { Prisma } from '@prisma/client';
import { z } from 'zod';

const dailyLimitSchema = z
  .string()
  .regex(/^\d{1,13}(?:\.\d{1,2})?$/, 'Daily limit must be a decimal with at most two fractional digits.')
  .transform((value) => new Prisma.Decimal(value))
  .refine((amount) => amount.gt(0), 'Daily limit must be greater than zero.');

export const cardIdParamsSchema = z.object({
  cardId: z.string().uuid(),
});

export const cardStatusBodySchema = z
  .object({
    status: z.enum(['ACTIVE', 'FROZEN']),
  })
  .strict();

export const cardControlsBodySchema = z
  .object({
    dailyLimit: dailyLimitSchema.optional(),
    onlineEnabled: z.boolean().optional(),
    contactlessEnabled: z.boolean().optional(),
  })
  .strict()
  .refine((body) => Object.keys(body).length > 0, {
    message: 'At least one field must be provided.',
  });

export type CardStatusInput = z.infer<typeof cardStatusBodySchema>;
export type CardControlsInput = z.infer<typeof cardControlsBodySchema>;
