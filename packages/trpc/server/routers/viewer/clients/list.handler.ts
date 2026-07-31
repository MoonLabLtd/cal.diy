import type { TrpcSessionUser } from "../../../types";
import type { TListInputSchema } from "./list.schema";

type ListOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TListInputSchema;
};

export const listHandler = async ({ ctx, input }: ListOptions) => {
  const { user } = ctx;
  const { search, limit, cursor } = input;

  const { prisma } = await import("@calcom/prisma");

  const searchFilter = search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" as const } },
          { email: { contains: search, mode: "insensitive" as const } },
        ],
      }
    : undefined;

  const attendees = await prisma.attendee.findMany({
    where: {
      booking: {
        userId: user.id,
      },
      ...(searchFilter ? { ...searchFilter } : {}),
    },
    select: {
      email: true,
      name: true,
      bookingId: true,
      booking: {
        select: {
          id: true,
          startTime: true,
          payment: {
            select: {
              amount: true,
            },
            where: {
              success: true,
            },
          },
        },
      },
    },
  });

  const aggregated = new Map<
    string,
    {
      name: string | null;
      email: string;
      bookingIds: Set<number>;
      totalSpent: number;
      firstBookingDate: Date;
      lastBookingDate: Date;
    }
  >();

  for (const attendee of attendees) {
    const booking = attendee.booking;
    if (!booking) continue;

    const key = attendee.email;
    let entry = aggregated.get(key);
    if (!entry) {
      entry = {
        name: attendee.name,
        email: key,
        bookingIds: new Set(),
        totalSpent: 0,
        firstBookingDate: booking.startTime,
        lastBookingDate: booking.startTime,
      };
      aggregated.set(key, entry);
    }

    if (attendee.bookingId !== null && !entry.bookingIds.has(attendee.bookingId)) {
      entry.bookingIds.add(attendee.bookingId);
      const bookingSpent = booking.payment.reduce((sum, p) => sum + p.amount, 0);
      entry.totalSpent += bookingSpent;
    }

    if (booking.startTime < entry.firstBookingDate) {
      entry.firstBookingDate = booking.startTime;
    }
    if (booking.startTime > entry.lastBookingDate) {
      entry.lastBookingDate = booking.startTime;
    }
  }

  const allClients = Array.from(aggregated.values()).sort(
    (a, b) => b.lastBookingDate.getTime() - a.lastBookingDate.getTime()
  );

  const total = allClients.length;
  const clients = allClients.slice(cursor, cursor + limit);

  return {
    clients: clients.map((c) => ({
      name: c.name || c.email.split("@")[0] || "Unknown Client",
      email: c.email,
      totalBookings: c.bookingIds.size,
      totalSpent: c.totalSpent,
      firstBookingDate: c.firstBookingDate,
      lastBookingDate: c.lastBookingDate,
    })),
    total,
    nextCursor: cursor + limit < total ? cursor + limit : null,
  };
};
