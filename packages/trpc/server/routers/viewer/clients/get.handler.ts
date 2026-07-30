import type { PrismaClient } from "@calcom/prisma/client";
import { TRPCError } from "@trpc/server";
import type { TrpcSessionUser } from "../../../types";
import type { TGetInputSchema } from "./get.schema";

type GetOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: PrismaClient;
  };
  input: TGetInputSchema;
};

export const getClientDetailHandler = async ({ ctx, input }: GetOptions) => {
  const { user, prisma } = ctx;
  const { email } = input;

  const attendees = await prisma.attendee.findMany({
    where: {
      email: { equals: email, mode: "insensitive" },
      booking: {
        userId: user.id,
      },
    },
    select: {
      email: true,
      name: true,
      booking: {
        select: {
          uid: true,
          title: true,
          startTime: true,
          endTime: true,
          status: true,
          payment: {
            where: { success: true },
            select: { amount: true },
          },
          eventType: {
            select: { title: true },
          },
        },
      },
    },
  });

  if (attendees.length === 0) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Client with email ${email} not found`,
    });
  }

  const mostRecentAttendee = attendees.reduce((latest, a) => {
    if (!latest.booking?.startTime) return a;
    if (!a.booking?.startTime) return latest;
    return a.booking.startTime > latest.booking.startTime ? a : latest;
  }, attendees[0]);

  const clientName = attendees.find((a) => a.name)?.name ?? mostRecentAttendee.name ?? null;

  let totalBookings = 0;
  let totalSpent = 0;
  let firstBooking: Date | null = null;
  let lastBooking: Date | null = null;

  const bookingSet = new Map<
    string,
    {
      uid: string;
      startTime: Date;
      endTime: Date;
      eventTypeTitle: string;
      status: string;
      amount: number;
    }
  >();

  for (const attendee of attendees) {
    const booking = attendee.booking;
    if (!booking) continue;

    totalBookings += 1;
    const bookingSpent = booking.payment.reduce((sum, p) => sum + p.amount, 0);
    totalSpent += bookingSpent;

    if (!firstBooking || booking.startTime < firstBooking) firstBooking = booking.startTime;
    if (!lastBooking || booking.startTime > lastBooking) lastBooking = booking.startTime;

    if (!bookingSet.has(booking.uid)) {
      bookingSet.set(booking.uid, {
        uid: booking.uid,
        startTime: booking.startTime,
        endTime: booking.endTime,
        eventTypeTitle: booking.eventType?.title ?? booking.title,
        status: booking.status,
        amount: bookingSpent,
      });
    }
  }

  const bookings = Array.from(bookingSet.values()).sort(
    (a, b) => b.startTime.getTime() - a.startTime.getTime()
  );

  return {
    name: clientName,
    email,
    totalBookings,
    totalSpent,
    firstBooking: firstBooking ?? new Date(),
    lastBooking: lastBooking ?? new Date(),
    bookings,
  };
};
