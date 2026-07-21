import { z } from "zod";

export const ZListClientsInputSchema = z.object({
  searchTerm: z.string().optional(),
  limit: z.number().min(1).max(100).default(50),
  offset: z.number().min(0).default(0),
});

export type TListClientsInputSchema = z.infer<typeof ZListClientsInputSchema>;
