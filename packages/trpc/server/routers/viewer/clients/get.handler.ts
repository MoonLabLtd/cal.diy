import type { PrismaClient } from "@calcom/prisma";
import { BookingStatus } from "@calcom/prisma/enums";
import type { TrpcSessionUser } from "@calcom/trpc/server/types";
import type { TGetInputSchema } from "./get.schema";

type GetOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: PrismaClient;
  };
  input: TGetInputSchema;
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

export const getHandler = async ({ ctx, input }: GetOptions): Promise<ClientDetail | null> => {
  const { prisma, user } = ctx;
  const { email, limit = 20, cursor } = input;

  // Get all attendees with this email for the current user's bookings
  const attendees = await prisma.attendee.findMany({
    where: {
      email: {
        equals: email,
        mode: "insensitive",
      },
      booking: {
        userId: user.id,
      },
    },
    select: {
      name: true,
      timeZone: true,
      phoneNumber: true,
      booking: {
        select: {
          id: true,
          uid: true,
          title: true,
          startTime: true,
          endTime: true,
          status: true,
          eventTypeId: true,
          eventType: {
            select: {
              title: true,
            },
          },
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
      booking: {
        startTime: "desc",
      },
    },
  });

  if (attendees.length === 0) {
    return null;
  }

  // Aggregate client info
  const firstAttendee = attendees[0];
  let totalBookings = 0;
  let totalSpent = 0;
  let currency: string | null = null;
  let firstBookingDate: Date | null = null;
  let lastBookingDate: Date | null = null;

  const bookings: ClientBooking[] = [];

  for (const attendee of attendees) {
    if (!attendee.booking) continue;

    const booking = attendee.booking;
    totalBookings++;

    const payment = booking.payment?.[0];
    const amount = payment?.success ? payment.amount : 0;
    totalSpent += amount;

    if (payment?.currency && !currency) {
      currency = payment.currency;
    }

    if (!firstBookingDate || booking.startTime < firstBookingDate) {
      firstBookingDate = booking.startTime;
    }
    if (!lastBookingDate || booking.startTime > lastBookingDate) {
      lastBookingDate = booking.startTime;
    }

    bookings.push({
      id: booking.id,
      uid: booking.uid,
      title: booking.title,
      startTime: booking.startTime,
      endTime: booking.endTime,
      status: booking.status,
      amount: payment?.success ? payment.amount : null,
      currency: payment?.currency || null,
      eventTypeId: booking.eventTypeId,
      eventTypeName: booking.eventType?.title || null,
    });
  }

  // Apply pagination to bookings
  const skip = cursor || 0;
  const paginatedBookings = bookings.slice(skip, skip + limit);
  const nextCursor = skip + limit < bookings.length ? skip + limit : undefined;

  return {
    email,
    name: firstAttendee.name,
    timeZone: firstAttendee.timeZone,
    phoneNumber: firstAttendee.phoneNumber,
    totalBookings,
    totalSpent,
    currency,
    firstBookingDate,
    lastBookingDate,
    bookings: paginatedBookings,
    nextCursor,
  };
};
