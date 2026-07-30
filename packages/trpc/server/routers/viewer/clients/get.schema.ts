import { z } from "zod";

export type TGetInputSchema = {
  email: string;
};

export const ZGetInputSchema: z.ZodType<TGetInputSchema> = z.object({
  email: z.string().email(),
});
