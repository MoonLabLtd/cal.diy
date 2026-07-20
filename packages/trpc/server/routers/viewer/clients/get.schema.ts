import { z } from "zod";

export const ZGetClientInputSchema = z.object({
  email: z.string().email(),
});

export type TGetClientInputSchema = z.infer<typeof ZGetClientInputSchema>;
