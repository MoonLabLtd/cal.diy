import { Prisma } from "@calcom/prisma/client";
import type { TrpcSessionUser } from "../../../types";
import type { TListInputSchema } from "./list.schema";

type ListOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: import("@calcom/prisma").PrismaClient;
  };
  input: TListInputSchema;
};

export type CurrencyBreakdown = {
  currency: string;
  amount: number;
};

export type ClientListEntry = {
  email: string;
  name: string;
  totalBookings: number;
  totalSpentCents: number;
  totalSpentPerCurrency: CurrencyBreakdown[];
  firstBookingDate: Date | null;
  lastBookingDate: Date | null;
};

type EmailPageRow = {
  email: string;
  name: string | null;
  total_bookings: bigint;
  first_booking: Date | null;
  last_booking: Date | null;
};

type PaymentBreakdownRow = {
  email: string;
  total_spent_cents: bigint | null;
  currency: string;
};

export const listHandler = async ({ ctx, input }: ListOptions) => {
  const { user, prisma } = ctx;

  const limit = input.limit;
  const offset = input.cursor ? parseInt(input.cursor, 10) : 0;
  const searchFilter = input.search?.trim() || null;
  const searchPattern = searchFilter ? `%${searchFilter}%` : null;

  const countRows = await prisma.$queryRaw<{ cnt: bigint }[]>`
    SELECT COUNT(DISTINCT a.email)::bigint AS cnt
    FROM "Attendee" a
    JOIN "Booking" b ON b.id = a."bookingId"
    WHERE b."userId" = ${user.id}
    ${
      searchFilter
        ? Prisma.sql`AND (a.email ILIKE ${searchPattern} OR a.name ILIKE ${searchPattern})`
        : Prisma.empty
    }
  `;
  const totalCount = Number(countRows[0]?.cnt ?? BigInt(0));

  const emailRows = await prisma.$queryRaw<EmailPageRow[]>`
    SELECT
      a.email,
      a.name,
      COUNT(DISTINCT b.id)::bigint AS total_bookings,
      MIN(b."startTime") AS first_booking,
      MAX(b."startTime") AS last_booking
    FROM "Attendee" a
    JOIN "Booking" b ON b.id = a."bookingId"
    WHERE b."userId" = ${user.id}
    ${
      searchFilter
        ? Prisma.sql`AND (a.email ILIKE ${searchPattern} OR a.name ILIKE ${searchPattern})`
        : Prisma.empty
    }
    GROUP BY a.email, a.name
    ORDER BY MAX(b."startTime") DESC NULLS LAST, a.email ASC
    LIMIT ${limit + 1}
    OFFSET ${offset}
  `;

  const hasMore = emailRows.length > limit;
  const pageEmails = hasMore ? emailRows.slice(0, limit) : emailRows;

  if (pageEmails.length === 0) {
    return {
      clients: [],
      totalCount,
      nextCursor: undefined,
    };
  }

  const emailList = pageEmails.map((r) => r.email);

  const paymentRows = await prisma.$queryRaw<PaymentBreakdownRow[]>`
    SELECT
      a.email,
      SUM(p.amount)::bigint AS total_spent_cents,
      p.currency
    FROM "Attendee" a
    JOIN "Booking" b ON b.id = a."bookingId"
    LEFT JOIN "Payment" p ON p."bookingId" = b.id AND p.success = true AND p.refunded = false
    WHERE b."userId" = ${user.id}
      AND a.email = ANY(${Prisma.join(emailList)})
    GROUP BY a.email, p.currency
  `;

  const paymentByEmail = new Map<string, CurrencyBreakdown[]>();
  for (const row of paymentRows) {
    if (!row.currency || row.total_spent_cents === null) continue;
    const list = paymentByEmail.get(row.email);
    const entry = { currency: row.currency, amount: Number(row.total_spent_cents) };
    if (list) {
      list.push(entry);
    } else {
      paymentByEmail.set(row.email, [entry]);
    }
  }

  const clients: ClientListEntry[] = pageEmails.map((row) => {
    const perCurrency = paymentByEmail.get(row.email) ?? [];
    const totalSpentCents = perCurrency.reduce((sum, c) => sum + c.amount, 0);
    return {
      email: row.email,
      name: row.name || row.email.split("@")[0] || "Unknown Client",
      totalBookings: Number(row.total_bookings),
      totalSpentCents,
      totalSpentPerCurrency: perCurrency,
      firstBookingDate: row.first_booking,
      lastBookingDate: row.last_booking,
    };
  });

  const nextCursor = hasMore ? (offset + limit).toString() : undefined;

  return {
    clients,
    totalCount,
    nextCursor,
  };
};
