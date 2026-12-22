import { z } from 'zod';

export const dashboardQuerySchema = z.object({
  months: z.coerce.number().int().min(1).max(12).default(6),
  recentLimit: z.coerce.number().int().min(1).max(50).default(10),
});

export type DashboardQueryInput = z.infer<typeof dashboardQuerySchema>;
