import type { PrismaClient } from "@calcom/prisma";
import type { TrpcSessionUser } from "@calcom/trpc/server/types";
import type { TListInputSchema } from "./list.schema";

type ListOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: PrismaClient;
  };
  input: TListInputSchema;
};

export type ClientListItem = {
  email: string;
  name: string;
  totalBookings: number;
  totalSpent: number;
  currency: string | null;
  firstBookingDate: Date | null;
  lastBookingDate: Date | null;
};

export const listHandler = async ({ ctx, input }: ListOptions): Promise<{
  clients: ClientListItem[];
  nextCursor: number | undefined;
  totalCount: number;
}> => {
  const { prisma, user } = ctx;
  const { cursor, limit = 50, search } = input;

  // Build the base query to find all attendees for the current user's bookings
  const whereClause: any = {
    booking: {
      userId: user.id,
    },
  };

  if (search) {
    whereClause.OR = [
      { email: { contains: search, mode: "insensitive" } },
      { name: { contains: search, mode: "insensitive" } },
    ];
  }

  // Get all attendees with their bookings and payments
  const attendees = await prisma.attendee.findMany({
    where: whereClause,
    select: {
      email: true,
      name: true,
      booking: {
        select: {
          id: true,
          startTime: true,
          payment: {
            select: {
              amount: true,
              currency: true,
              success: true,
            },
          },
        },
      },
    },
    orderBy: {
      email: "asc",
    },
  });

  // Aggregate by email
  const clientMap = new Map<string, ClientListItem>();

  for (const attendee of attendees) {
    const email = attendee.email.toLowerCase();
    const existing = clientMap.get(email);

    const bookingCount = 1;
    const payment = attendee.booking?.payment?.[0];
    const amount = payment?.success ? payment.amount : 0;
    const currency = payment?.currency || null;
    const bookingDate = attendee.booking?.startTime || null;

    if (existing) {
      existing.totalBookings += bookingCount;
      existing.totalSpent += amount;
      if (bookingDate) {
        if (!existing.firstBookingDate || bookingDate < existing.firstBookingDate) {
          existing.firstBookingDate = bookingDate;
        }
        if (!existing.lastBookingDate || bookingDate > existing.lastBookingDate) {
          existing.lastBookingDate = bookingDate;
        }
      }
      // Use the most recent name if different
      if (attendee.name && attendee.name !== existing.name) {
        existing.name = attendee.name;
      }
    } else {
      clientMap.set(email, {
        email: attendee.email,
        name: attendee.name,
        totalBookings: bookingCount,
        totalSpent: amount,
        currency,
        firstBookingDate: bookingDate,
        lastBookingDate: bookingDate,
      });
    }
  }

  // Convert to array and sort
  let clients = Array.from(clientMap.values());
  
  // Sort by last booking date (most recent first)
  clients.sort((a, b) => {
    if (!a.lastBookingDate && !b.lastBookingDate) return 0;
    if (!a.lastBookingDate) return 1;
    if (!b.lastBookingDate) return -1;
    return b.lastBookingDate.getTime() - a.lastBookingDate.getTime();
  });

  const totalCount = clients.length;

  // Apply pagination
  const skip = cursor || 0;
  clients = clients.slice(skip, skip + limit);

  const nextCursor = skip + limit < totalCount ? skip + limit : undefined;

  return {
    clients,
    nextCursor,
    totalCount,
  };
};
