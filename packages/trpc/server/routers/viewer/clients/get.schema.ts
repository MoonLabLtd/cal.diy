import { z } from "zod";

export const ZGetInputSchema = z.object({
  email: z.string().email(),
  limit: z.number().min(1).max(100).default(20),
  cursor: z.number().optional(),
});

export type TGetInputSchema = z.infer<typeof ZGetInputSchema>;
