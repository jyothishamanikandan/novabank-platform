import { z } from 'zod';

const optionalText = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .transform((value) => value || null)
    .optional();

export const createBeneficiaryBodySchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    bankName: z.string().trim().min(1).max(120),
    accountNumber: z.string().trim().min(1).max(128),
    routingCode: optionalText(64),
    nickname: optionalText(80),
  })
  .strict();

export const updateBeneficiaryBodySchema = createBeneficiaryBodySchema
  .partial()
  .strict()
  .refine((body) => Object.keys(body).length > 0, {
    message: 'At least one field must be provided.',
  });

export const beneficiaryIdParamsSchema = z.object({
  beneficiaryId: z.string().uuid(),
});

export type CreateBeneficiaryInput = z.infer<typeof createBeneficiaryBodySchema>;
export type UpdateBeneficiaryInput = z.infer<typeof updateBeneficiaryBodySchema>;
