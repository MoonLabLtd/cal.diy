import { z } from "zod";

export const clientListSchema = z.object({
  cursor: z.number().optional(),
  limit: z.number().min(1).max(100).default(50),
  search: z.string().optional(),
});

export const clientGetSchema = z.object({
  email: z.string().email(),
  limit: z.number().min(1).max(100).default(20),
  cursor: z.number().optional(),
});

export type ClientListSchema = z.infer<typeof clientListSchema>;
export type ClientGetSchema = z.infer<typeof clientGetSchema>;

export type ClientListItem = {
  email: string;
  name: string;
  totalBookings: number;
  totalSpent: number;
  currency: string | null;
  firstBookingDate: Date | null;
  lastBookingDate: Date | null;
};

export type ClientDetail = {
  email: string;
  name: string;
  timeZone: string | null;
  phoneNumber: string | null;
  totalBookings: number;
  totalSpent: number;
  currency: string | null;
  firstBookingDate: Date | null;
  lastBookingDate: Date | null;
  bookings: ClientBooking[];
  nextCursor: number | undefined;
};

export type ClientBooking = {
  id: number;
  uid: string;
  title: string;
  startTime: Date;
  endTime: Date;
  status: string;
  amount: number | null;
  currency: string | null;
  eventTypeId: number | null;
  eventTypeName: string | null;
};
