import type { Prisma, PrismaClient } from "@calcom/prisma/client";
import type { TrpcSessionUser } from "../../../types";
import type { TListInputSchema } from "./list.schema";

type ListOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: PrismaClient;
  };
  input: TListInputSchema;
};

type ClientSummary = {
  email: string;
  name: string | null;
  totalBookings: number;
  totalSpent: number;
  lastBooking: Date;
  firstBooking: Date;
};

export const getClientListHandler = async ({ ctx, input }: ListOptions) => {
  const { user, prisma } = ctx;
  const { search, sort, take, cursor } = input;

  const sortKey = sort?.key ?? "lastBooking";
  const sortDir = sort?.dir ?? "desc";

  const where: Prisma.AttendeeWhereInput = {
    booking: {
      userId: user.id,
    },
  };

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ];
  }

  const grouped = await prisma.attendee.groupBy({
    by: ["email"],
    _count: { email: true },
    where,
    orderBy: { email: "asc" },
    take: take ? take + 50 : 70,
  });

  let filteredGrouped = grouped;

  if (cursor) {
    const cursorIndex = grouped.findIndex((g) => g.email === cursor);
    if (cursorIndex !== -1) {
      filteredGrouped = grouped.slice(cursorIndex + 1);
    }
  }

  const emails = filteredGrouped.map((g) => g.email);

  const attendeeRecords = await prisma.attendee.findMany({
    where: { email: { in: emails } },
    select: {
      email: true,
      name: true,
      booking: {
        select: {
          id: true,
          startTime: true,
          payment: {
            where: { success: true },
            select: { amount: true },
          },
        },
      },
    },
  });

  const recordsByEmail = new Map<
    string,
    {
      name: string | null;
      bookings: { id: number; startTime: Date; payments: { amount: number }[] }[];
    }
  >();

  for (const record of attendeeRecords) {
    const existing = recordsByEmail.get(record.email);
    if (existing) {
      if (!existing.name && record.name) {
        existing.name = record.name;
      }
      if (record.booking) {
        existing.bookings.push({
          id: record.booking.id,
          startTime: record.booking.startTime,
          payments: record.booking.payment,
        });
      }
    } else {
      recordsByEmail.set(record.email, {
        name: record.name,
        bookings: record.booking
          ? [{ id: record.booking.id, startTime: record.booking.startTime, payments: record.booking.payment }]
          : [],
      });
    }
  }

  const clients: ClientSummary[] = filteredGrouped.map((group) => {
    const info = recordsByEmail.get(group.email);
    const bookings = info?.bookings ?? [];
    const uniqueBookingIds = new Set(bookings.map((b) => b.id));
    const spentByBookingId = new Map<number, number>();
    let lastBooking = new Date(0);
    let firstBooking = new Date(8640000000000000);

    for (const b of bookings) {
      if (!spentByBookingId.has(b.id)) {
        spentByBookingId.set(
          b.id,
          b.payments.reduce((sum, p) => sum + p.amount, 0)
        );
      }
      if (b.startTime > lastBooking) lastBooking = b.startTime;
      if (b.startTime < firstBooking) firstBooking = b.startTime;
    }

    let totalSpent = 0;
    spentByBookingId.forEach((spent) => {
      totalSpent += spent;
    });

    return {
      email: group.email,
      name: info?.name ?? null,
      totalBookings: uniqueBookingIds.size,
      totalSpent,
      lastBooking,
      firstBooking: firstBooking.getTime() === 8640000000000000 ? lastBooking : firstBooking,
    };
  });

  clients.sort((a, b) => {
    let comparison = 0;
    switch (sortKey) {
      case "name":
        comparison = (a.name ?? "").localeCompare(b.name ?? "");
        break;
      case "email":
        comparison = a.email.localeCompare(b.email);
        break;
      case "totalBookings":
        comparison = a.totalBookings - b.totalBookings;
        break;
      case "totalSpent":
        comparison = a.totalSpent - b.totalSpent;
        break;
      case "lastBooking":
        comparison = a.lastBooking.getTime() - b.lastBooking.getTime();
        break;
      case "firstBooking":
        comparison = a.firstBooking.getTime() - b.firstBooking.getTime();
        break;
    }
    return sortDir === "asc" ? comparison : -comparison;
  });

  const totalCount = clients.length;
  const pagedClients = clients.slice(0, take);
  const nextCursor = pagedClients.length === take ? (clients[take - 1]?.email ?? null) : null;

  return {
    clients: pagedClients,
    nextCursor,
    totalCount,
  };
};
