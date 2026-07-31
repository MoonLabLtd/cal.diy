import type { TrpcSessionUser } from "../../../types";
import type { TGetInputSchema } from "./get.schema";

type GetOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: import("@calcom/prisma").PrismaClient;
  };
  input: TGetInputSchema;
};

type CurrencyBreakdown = {
  currency: string;
  amount: number;
};

type BookingEntry = {
  id: number;
  uid: string;
  startTime: Date;
  eventTypeTitle: string | null;
  status: string;
  amountCents: number | null;
  currency: string | null;
};

export const getHandler = async ({ ctx, input }: GetOptions) => {
  const { user, prisma } = ctx;

  const attendees = await prisma.attendee.findMany({
    where: {
      email: input.email,
      booking: {
        userId: user.id,
      },
    },
    select: {
      id: true,
      email: true,
      name: true,
      booking: {
        select: {
          id: true,
          uid: true,
          startTime: true,
          status: true,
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
              refunded: true,
            },
            where: {
              success: true,
              refunded: false,
            },
          },
        },
      },
    },
  });

  if (attendees.length === 0) {
    return {
      email: input.email,
      name: input.email.split("@")[0] || "Unknown Client",
      totalBookings: 0,
      totalSpentCents: 0,
      totalSpentPerCurrency: [],
      firstBookingDate: null,
      lastBookingDate: null,
      bookings: [],
    };
  }

  const deduplicatedBookings = new Map<number, BookingEntry>();
  const perCurrencyMap = new Map<string, number>();

  for (const attendee of attendees) {
    const booking = attendee.booking;
    if (!booking) continue;

    const bookingId = booking.id;
    if (!deduplicatedBookings.has(bookingId)) {
      deduplicatedBookings.set(bookingId, {
        id: booking.id,
        uid: booking.uid,
        startTime: booking.startTime,
        eventTypeTitle: booking.eventType?.title || null,
        status: booking.status,
        amountCents: null,
        currency: null,
      });
    }

    const entry = deduplicatedBookings.get(bookingId);
    if (!entry) continue;
    for (const payment of booking.payment) {
      if (payment.success && !payment.refunded) {
        entry.amountCents = (entry.amountCents ?? 0) + payment.amount;
        entry.currency = payment.currency;
        const prev = perCurrencyMap.get(payment.currency) ?? 0;
        perCurrencyMap.set(payment.currency, prev + payment.amount);
      }
    }
  }

  const bookings = Array.from(deduplicatedBookings.values()).sort(
    (a, b) => b.startTime.getTime() - a.startTime.getTime()
  );

  const totalSpentCents = Array.from(perCurrencyMap.values()).reduce((sum, val) => sum + val, 0);

  const totalSpentPerCurrency: CurrencyBreakdown[] = Array.from(perCurrencyMap.entries()).map(
    ([currency, amount]) => ({ currency, amount })
  );

  const startTimes = bookings.map((b) => b.startTime);
  const firstBookingDate =
    startTimes.length > 0 ? new Date(Math.min(...startTimes.map((d) => d.getTime()))) : null;
  const lastBookingDate =
    startTimes.length > 0 ? new Date(Math.max(...startTimes.map((d) => d.getTime()))) : null;

  return {
    email: input.email,
    name: attendees[0].name || input.email.split("@")[0] || "Unknown Client",
    totalBookings: bookings.length,
    totalSpentCents,
    totalSpentPerCurrency,
    firstBookingDate,
    lastBookingDate,
    bookings,
  };
};
