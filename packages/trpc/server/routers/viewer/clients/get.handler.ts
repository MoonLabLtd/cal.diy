import { TRPCError } from "@trpc/server";
import type { TrpcSessionUser } from "../../../types";
import type { TGetInputSchema } from "./get.schema";

type GetOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TGetInputSchema;
};

export const getHandler = async ({ ctx, input }: GetOptions) => {
  const { user } = ctx;
  const { email } = input;

  const { prisma } = await import("@calcom/prisma");

  const attendees = await prisma.attendee.findMany({
    where: {
      email,
      booking: {
        userId: user.id,
      },
    },
    select: {
      name: true,
      email: true,
      booking: {
        select: {
          id: true,
          uid: true,
          startTime: true,
          title: true,
          status: true,
          eventType: {
            select: {
              title: true,
            },
          },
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

  if (attendees.length === 0) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Client not found",
    });
  }

  const bookingMap = new Map<
    number,
    {
      id: number;
      uid: string;
      startTime: Date;
      title: string;
      status: string;
      eventTypeTitle: string | null;
      amount: number;
    }
  >();

  for (const attendee of attendees) {
    const booking = attendee.booking;
    if (!booking) continue;

    if (!bookingMap.has(booking.id)) {
      const bookingSpent = booking.payment.reduce((sum, p) => sum + p.amount, 0);
      bookingMap.set(booking.id, {
        id: booking.id,
        uid: booking.uid,
        startTime: booking.startTime,
        title: booking.title,
        status: booking.status,
        eventTypeTitle: booking.eventType?.title ?? null,
        amount: bookingSpent,
      });
    }
  }

  const bookings = Array.from(bookingMap.values()).sort(
    (a, b) => b.startTime.getTime() - a.startTime.getTime()
  );

  const totalBookings = bookings.length;
  const totalSpent = bookings.reduce((sum, b) => sum + b.amount, 0);
  const lastBookingDate = bookings.length > 0 ? bookings[0].startTime : new Date();
  const firstBookingDate = bookings.length > 0 ? bookings[bookings.length - 1].startTime : new Date();

  return {
    client: {
      name: attendees[0].name || attendees[0].email.split("@")[0] || "Unknown Client",
      email: attendees[0].email,
      totalBookings,
      totalSpent,
      firstBookingDate,
      lastBookingDate,
    },
    bookings: bookings.map((b) => ({
      id: b.id,
      uid: b.uid,
      date: b.startTime,
      title: b.title,
      eventTypeTitle: b.eventTypeTitle || "Booking",
      status: b.status,
      amount: b.amount,
    })),
  };
};
