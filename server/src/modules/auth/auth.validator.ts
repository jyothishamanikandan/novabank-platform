import { z } from 'zod';

const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(72, 'Password must not exceed 72 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

export const registerSchema = z.object({
  firstName: z.string().trim().min(2, 'First name must be at least 2 characters').max(60),
  lastName: z.string().trim().min(2, 'Last name must be at least 2 characters').max(60),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(120),
  phone: z
    .string()
    .trim()
    .max(25)
    .regex(/^[+0-9()\-\s]*$/, 'Please enter a valid phone number')
    .optional()
    .or(z.literal('')),
  password: strongPasswordSchema,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
