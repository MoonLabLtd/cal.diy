import type { PrismaClient } from "@calcom/prisma/client";
import { Prisma } from "@calcom/prisma/client";
import { BookingStatus } from "@calcom/prisma/enums";

import type { TrpcSessionUser } from "../../../types";
import type { TListClientsInputSchema } from "./list.schema";

type ListClientsOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: PrismaClient;
  };
  input: TListClientsInputSchema;
};

export const listClientsHandler = async ({ ctx, input }: ListClientsOptions) => {
  const { user } = ctx;
  const { searchTerm, limit, offset } = input;

  // Build the base query for attendees with their bookings
  // We need to find attendees whose bookings belong to the current user
  const whereClause: Prisma.AttendeeWhereInput = {
    booking: {
      userId: user.id,
    },
  };

  // Add search filter if provided
  if (searchTerm && searchTerm.trim() !== "") {
    const searchPattern = `%${searchTerm.trim().toLowerCase()}%`;
    whereClause.OR = [
      {
        email: {
          contains: searchTerm.trim(),
          mode: "insensitive",
        },
      },
      {
        name: {
          contains: searchTerm.trim(),
          mode: "insensitive",
        },
      },
    ];
  }

  // Get all attendees for the user's bookings, grouped by email
  const attendees = await ctx.prisma.attendee.findMany({
    where: whereClause,
    select: {
      email: true,
      name: true,
      booking: {
        select: {
          id: true,
          startTime: true,
          status: true,
          paid: true,
          payment: {
            where: {
              success: true,
            },
            select: {
              amount: true,
              currency: true,
            },
          },
        },
      },
    },
  });

  // Group by email and aggregate data
  const clientMap = new Map<
    string,
    {
      email: string;
      name: string;
      totalBookings: number;
      totalSpent: number;
      currencies: Set<string>;
      firstBookingDate: Date;
      lastBookingDate: Date;
    }
  >();

  for (const attendee of attendees) {
    if (!attendee.booking) continue;

    const existing = clientMap.get(attendee.email);
    const booking = attendee.booking;
    const amountPaid = booking.payment.reduce((sum, p) => sum + p.amount, 0);
    const currencies = new Set(booking.payment.map((p) => p.currency));

    if (existing) {
      existing.totalBookings += 1;
      existing.totalSpent += amountPaid;
      booking.payment.forEach((p) => existing.currencies.add(p.currency));
      if (booking.startTime < existing.firstBookingDate) {
        existing.firstBookingDate = booking.startTime;
      }
      if (booking.startTime > existing.lastBookingDate) {
        existing.lastBookingDate = booking.startTime;
      }
    } else {
      clientMap.set(attendee.email, {
        email: attendee.email,
        name: attendee.name,
        totalBookings: 1,
        totalSpent: amountPaid,
        currencies,
        firstBookingDate: booking.startTime,
        lastBookingDate: booking.startTime,
      });
    }
  }

  // Convert to array and sort by last booking date (most recent first)
  const clients = Array.from(clientMap.values()).sort(
    (a, b) => b.lastBookingDate.getTime() - a.lastBookingDate.getTime()
  );

  // Apply pagination
  const totalClients = clients.length;
  const paginatedClients = clients.slice(offset, offset + limit);

  return {
    clients: paginatedClients.map((client) => ({
      email: client.email,
      name: client.name,
      totalBookings: client.totalBookings,
      totalSpent: client.totalSpent,
      currencies: Array.from(client.currencies),
      firstBookingDate: client.firstBookingDate.toISOString(),
      lastBookingDate: client.lastBookingDate.toISOString(),
    })),
    totalCount: totalClients,
    hasMore: offset + limit < totalClients,
  };
};
