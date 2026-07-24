import { z } from "zod";

export const ZListInputSchema = z.object({
  cursor: z.number().optional(),
  limit: z.number().min(1).max(100).default(50),
  search: z.string().optional(),
});

export type TListInputSchema = z.infer<typeof ZListInputSchema>;
