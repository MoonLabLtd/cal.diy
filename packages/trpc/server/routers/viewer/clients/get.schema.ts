import { z } from "zod";

export const ZGetInputSchema = z.object({
  email: z.string().email().trim(),
});

export type TGetInputSchema = z.infer<typeof ZGetInputSchema>;
