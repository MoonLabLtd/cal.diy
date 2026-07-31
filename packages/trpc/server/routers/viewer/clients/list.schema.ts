import { z } from "zod";

export const ZListInputSchema = z.object({
  limit: z.number().min(1).max(100).default(50),
  cursor: z.string().optional(),
  search: z.string().optional(),
});

export type TListInputSchema = z.infer<typeof ZListInputSchema>;
