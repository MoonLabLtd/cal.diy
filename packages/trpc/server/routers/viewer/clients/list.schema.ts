import { z } from "zod";

export const ZListInputSchema = z.object({
  search: z.string().optional(),
  limit: z.number().min(1).max(100).default(50),
  cursor: z.number().min(0).default(0),
});

export type TListInputSchema = z.infer<typeof ZListInputSchema>;
