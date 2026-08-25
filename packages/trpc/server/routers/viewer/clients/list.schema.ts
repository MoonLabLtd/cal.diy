import { z } from "zod";

export const clientListSortBySchema = z.enum(["name", "email", "totalSpent", "lastBookingDate"]);

export const ZListInputSchema = z.object({
  search: z.string().max(100).trim().optional(),
  sortBy: clientListSortBySchema.default("lastBookingDate"),
  sortDirection: z.enum(["asc", "desc"]).default("desc"),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});

export type TListInputSchema = z.infer<typeof ZListInputSchema>;
