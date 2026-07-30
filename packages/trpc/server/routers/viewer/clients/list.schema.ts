import { z } from "zod";

export type TListInputSchema = {
  search?: string;
  sort?: {
    key: "name" | "email" | "totalBookings" | "totalSpent" | "lastBooking" | "firstBooking";
    dir: "asc" | "desc";
  };
  take?: number;
  cursor?: string;
};

export const ZListInputSchema: z.ZodType<TListInputSchema> = z.object({
  search: z.string().optional(),
  sort: z
    .object({
      key: z.enum(["name", "email", "totalBookings", "totalSpent", "lastBooking", "firstBooking"]),
      dir: z.enum(["asc", "desc"]),
    })
    .optional()
    .default({ key: "lastBooking", dir: "desc" }),
  take: z.number().int().min(1).max(100).default(20),
  cursor: z.string().optional(),
});
