import { getCurrencySymbol } from "@calcom/lib/currencyConversions";
import { prisma } from "@calcom/prisma";
import { Prisma } from "@calcom/prisma/client";

export type ClientListSortBy = "name" | "email" | "totalSpent" | "lastBookingDate";

export type ClientListItem = {
  email: string;
  name: string;
  totalBookings: number;
  totalSpent: number;
  currency: string;
  currencySymbol: string;
  firstBookingDate: string;
  firstBookingDateDisplay: string;
  lastBookingDate: string;
  lastBookingDateDisplay: string;
};

export type ClientListResult = {
  clients: ClientListItem[];
  pagination: {
    page: number;
    pageSize: number;
    totalClients: number;
    totalPages: number;
    hasPreviousPage: boolean;
    hasNextPage: boolean;
  };
};

type ClientAggregationUser = {
  id: number;
  locale?: string | null;
  timeZone?: string | null;
  timeFormat?: number | null;
};

type ListOptions = {
  search?: string;
  sortBy?: ClientListSortBy;
  sortDirection?: "asc" | "desc";
  page?: number;
  pageSize?: number;
};

const normalizeEmail = (email: string) => email.trim().toLowerCase();
const isInvalidEmail = (email: string | null | undefined) => !email || email.trim() === "";

const formatDate = (iso: Date, timeZone: string, locale: string) =>
  new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone,
  }).format(iso);

const formatTime = (iso: Date, timeZone: string, locale: string, timeFormat?: number | null) =>
  new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "numeric",
    hour12: timeFormat !== 24,
    timeZone,
  }).format(iso);

export class ClientAggregationService {
  private readonly userId: number;
  private readonly locale: string;
  private readonly timeZone: string;
  private readonly timeFormat: number | null;

  constructor(user: ClientAggregationUser) {
    this.userId = user.id;
    this.locale = user.locale || "en";
    this.timeZone = user.timeZone || "UTC";
    this.timeFormat = user.timeFormat ?? null;
  }

  async list(options: ListOptions): Promise<ClientListResult> {
    const page = Math.max(1, options.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, options.pageSize ?? 20));
    const offset = (page - 1) * pageSize;
    const sortBy = options.sortBy ?? "lastBookingDate";
    const sortDirection = options.sortDirection === "asc" ? "ASC" : "DESC";
    const search = options.search?.trim() ?? null;

    const sortColumn = this.getSortColumn(sortBy);

    const searchPredicate = search
      ? Prisma.sql`WHERE c."email" ILIKE '%' || ${search} || '%' OR c."name" ILIKE '%' || ${search} || '%'`
      : Prisma.sql``;

    const orderPredicate = Prisma.sql`ORDER BY c."${Prisma.raw(sortColumn)}" ${Prisma.raw(
      sortDirection
    )}, c."email_key" ASC`;

    const rows = await prisma.$queryRaw<
      {
        email_key: string;
        email: string;
        name: string;
        total_bookings: number;
        total_spent: number;
        currency: string;
        first_booking_date: Date;
        last_booking_date: Date;
      }[]
    >`
      WITH scope AS (
        SELECT "id", "startTime", "eventTypeId"
        FROM "Booking"
        WHERE "userId" = ${this.userId}
      ),
      payment_net AS (
        SELECT p."bookingId" AS booking_id, SUM(p."amount") AS net
        FROM "Payment" p
        JOIN scope s ON s."id" = p."bookingId"
        WHERE p."success" AND NOT p."refunded"
        GROUP BY p."bookingId"
      ),
      attendee_booking AS (
        SELECT
          a."email" AS email,
          a."name" AS name,
          s."id" AS booking_id,
          s."startTime" AS start_time,
          s."eventTypeId" AS event_type_id
        FROM "Attendee" a
        JOIN scope s ON s."id" = a."bookingId"
        WHERE a."email" IS NOT NULL AND BTRIM(a."email") <> ''
      ),
      latest_name AS (
        SELECT DISTINCT ON (LOWER(ab."email"))
          LOWER(ab."email") AS email_key,
          ab."name",
          ab."email",
          COALESCE(et."currency", 'USD') AS currency
        FROM attendee_booking ab
        LEFT JOIN "EventType" et ON et."id" = ab."event_type_id"
        ORDER BY LOWER(ab."email"), ab."start_time" DESC, ab."booking_id" DESC
      ),
      client_booking AS (
        SELECT DISTINCT ON (LOWER(ab."email"), ab."booking_id")
          LOWER(ab."email") AS email_key,
          ab."email",
          ab."booking_id",
          ab."start_time",
          COALESCE(pn."net", 0) AS net
        FROM attendee_booking ab
        LEFT JOIN payment_net pn ON pn."booking_id" = ab."booking_id"
        ORDER BY LOWER(ab."email"), ab."booking_id"
      ),
      aggregated AS (
        SELECT
          cb."email_key",
          MIN(cb."email") AS email,
          MIN(ln."name") AS name,
          COUNT(*) AS total_bookings,
          COALESCE(SUM(cb."net"), 0) AS total_spent,
          MIN(ln."currency") AS currency,
          MIN(cb."start_time") AS first_booking_date,
          MAX(cb."start_time") AS last_booking_date
        FROM client_booking cb
        JOIN latest_name ln ON ln."email_key" = cb."email_key"
        GROUP BY cb."email_key"
      )
      SELECT * FROM aggregated c
      ${searchPredicate}
      ${orderPredicate}
      LIMIT ${pageSize} OFFSET ${offset}
    `;

    const countResult = await prisma.$queryRaw<{ count: bigint }[]>`
      WITH scope AS (
        SELECT "id", "startTime", "eventTypeId"
        FROM "Booking"
        WHERE "userId" = ${this.userId}
      ),
      payment_net AS (
        SELECT p."bookingId" AS booking_id, SUM(p."amount") AS net
        FROM "Payment" p
        JOIN scope s ON s."id" = p."bookingId"
        WHERE p."success" AND NOT p."refunded"
        GROUP BY p."bookingId"
      ),
      attendee_booking AS (
        SELECT
          a."email" AS email,
          a."name" AS name,
          s."id" AS booking_id,
          s."startTime" AS start_time
        FROM "Attendee" a
        JOIN scope s ON s."id" = a."bookingId"
        WHERE a."email" IS NOT NULL AND BTRIM(a."email") <> ''
      ),
      latest_name AS (
        SELECT DISTINCT ON (LOWER(ab."email"))
          LOWER(ab."email") AS email_key,
          ab."name"
        FROM attendee_booking ab
        ORDER BY LOWER(ab."email"), ab."start_time" DESC, ab."booking_id" DESC
      ),
      client_booking AS (
        SELECT DISTINCT ON (LOWER(ab."email"), ab."booking_id")
          LOWER(ab."email") AS email_key,
          ab."email",
          ab."booking_id",
          ab."start_time",
          COALESCE(pn."net", 0) AS net
        FROM attendee_booking ab
        LEFT JOIN payment_net pn ON pn."booking_id" = ab."booking_id"
        ORDER BY LOWER(ab."email"), ab."booking_id"
      ),
      aggregated AS (
        SELECT
          cb."email_key",
          MIN(cb."email") AS email,
          MIN(ln."name") AS name,
          COUNT(*) AS total_bookings,
          COALESCE(SUM(cb."net"), 0) AS total_spent,
          MIN(cb."start_time") AS first_booking_date,
          MAX(cb."start_time") AS last_booking_date
        FROM client_booking cb
        JOIN latest_name ln ON ln."email_key" = cb."email_key"
        GROUP BY cb."email_key"
      )
      SELECT COUNT(*)::bigint AS count FROM aggregated c
      ${searchPredicate}
    `;

    const totalClients = Number(countResult[0]?.count ?? 0);
    const totalPages = Math.max(1, Math.ceil(totalClients / pageSize));

    const clients: ClientListItem[] = rows.map((row) => {
      const currency = row.currency || "USD";
      return {
        email: row.email,
        name: row.name || row.email,
        totalBookings: Number(row.total_bookings),
        totalSpent: Number(row.total_spent),
        currency,
        currencySymbol: getCurrencySymbol(currency),
        firstBookingDate: row.first_booking_date.toISOString(),
        firstBookingDateDisplay: formatDate(row.first_booking_date, this.timeZone, this.locale),
        lastBookingDate: row.last_booking_date.toISOString(),
        lastBookingDateDisplay: formatDate(row.last_booking_date, this.timeZone, this.locale),
      };
    });

    return {
      clients,
      pagination: {
        page,
        pageSize,
        totalClients,
        totalPages,
        hasPreviousPage: page > 1,
        hasNextPage: page < totalPages,
      },
    };
  }

  async get(email: string): Promise<{
    client: ClientListItem;
    bookings: {
      id: string;
      date: string;
      dateDisplay: string;
      time: string;
      serviceName: string;
      status: string;
      paymentAmount: number;
      currency: string;
      currencySymbol: string;
      bookingUrl: string;
    }[];
  }> {
    const normalizedEmail = normalizeEmail(email);
    if (isInvalidEmail(normalizedEmail)) {
      return {
        client: {
          email: normalizedEmail,
          name: normalizedEmail,
          totalBookings: 0,
          totalSpent: 0,
          currency: "USD",
          currencySymbol: "$",
          firstBookingDate: "",
          firstBookingDateDisplay: "",
          lastBookingDate: "",
          lastBookingDateDisplay: "",
        },
        bookings: [],
      };
    }

    const header = await prisma.$queryRaw<
      {
        email: string;
        name: string;
        total_bookings: number;
        total_spent: number;
        currency: string;
        first_booking_date: Date | null;
        last_booking_date: Date | null;
      }[]
    >`
      WITH scope AS (
        SELECT "id", "startTime", "eventTypeId"
        FROM "Booking"
        WHERE "userId" = ${this.userId}
      ),
      payment_net AS (
        SELECT p."bookingId" AS booking_id, SUM(p."amount") AS net
        FROM "Payment" p
        JOIN scope s ON s."id" = p."bookingId"
        WHERE p."success" AND NOT p."refunded"
        GROUP BY p."bookingId"
      ),
      attendee_booking AS (
        SELECT
          a."email" AS email,
          LOWER(a."email") AS email_key,
          a."name" AS name,
          s."id" AS booking_id,
          s."startTime" AS start_time,
          s."eventTypeId" AS event_type_id
        FROM "Attendee" a
        JOIN scope s ON s."id" = a."bookingId"
        WHERE LOWER(a."email") = ${normalizedEmail}
          AND a."email" IS NOT NULL AND BTRIM(a."email") <> ''
      ),
      latest_name AS (
        SELECT DISTINCT ON (LOWER(ab."email"))
          LOWER(ab."email") AS email_key,
          ab."name",
          ab."email",
          COALESCE(et."currency", 'USD') AS currency
        FROM attendee_booking ab
        LEFT JOIN "EventType" et ON et."id" = ab."event_type_id"
        ORDER BY LOWER(ab."email"), ab."start_time" DESC, ab."booking_id" DESC
      ),
      client_booking AS (
        SELECT DISTINCT ON (LOWER(ab."email"), ab."booking_id")
          LOWER(ab."email") AS email_key,
          ab."booking_id",
          ab."start_time",
          COALESCE(pn."net", 0) AS net
        FROM attendee_booking ab
        LEFT JOIN payment_net pn ON pn."booking_id" = ab."booking_id"
        ORDER BY LOWER(ab."email"), ab."booking_id"
      )
      SELECT
        (SELECT ln."email" FROM latest_name ln LIMIT 1) AS email,
        COALESCE((SELECT ln."name" FROM latest_name ln LIMIT 1), '') AS name,
        COUNT(*) AS total_bookings,
        COALESCE(SUM(cb."net"), 0) AS total_spent,
        COALESCE((SELECT ln."currency" FROM latest_name ln LIMIT 1), 'USD') AS currency,
        MIN(cb."start_time") AS first_booking_date,
        MAX(cb."start_time") AS last_booking_date
      FROM client_booking cb
    `;

    const row = header[0];
    if (!row) {
      return {
        client: {
          email: normalizedEmail,
          name: normalizedEmail,
          totalBookings: 0,
          totalSpent: 0,
          currency: "USD",
          currencySymbol: "$",
          firstBookingDate: "",
          firstBookingDateDisplay: "",
          lastBookingDate: "",
          lastBookingDateDisplay: "",
        },
        bookings: [],
      };
    }

    const bookingRows = await prisma.$queryRaw<
      {
        id: number;
        uid: string;
        start_time: Date;
        service_name: string | null;
        status: string;
        payment_amount: number;
        currency: string;
      }[]
    >`
      SELECT * FROM (
        SELECT DISTINCT ON (b."id")
          b."id",
          b."uid",
          b."startTime" AS start_time,
          COALESCE(et."title", 'Deleted Event Type') AS service_name,
          b."status" AS status,
          COALESCE(pn."net", 0) AS payment_amount,
          COALESCE(et."currency", 'USD') AS currency
        FROM "Booking" b
        JOIN "Attendee" a ON a."bookingId" = b."id"
        LEFT JOIN (
          SELECT p."bookingId" AS booking_id, SUM(p."amount") AS net
          FROM "Payment" p
          WHERE p."success" AND NOT p."refunded"
          GROUP BY p."bookingId"
        ) pn ON pn."booking_id" = b."id"
        LEFT JOIN "EventType" et ON et."id" = b."eventTypeId"
        WHERE b."userId" = ${this.userId}
          AND LOWER(a."email") = ${normalizedEmail}
          AND a."email" IS NOT NULL AND BTRIM(a."email") <> ''
        ORDER BY b."id"
      ) t
      ORDER BY t."start_time" DESC, t."id" DESC
    `;

    const client = {
      email: row.email,
      name: row.name || row.email,
      totalBookings: Number(row.total_bookings),
      totalSpent: Number(row.total_spent),
      currency: row.currency || "USD",
      currencySymbol: getCurrencySymbol(row.currency || "USD"),
      firstBookingDate: row.first_booking_date?.toISOString() ?? "",
      firstBookingDateDisplay: row.first_booking_date
        ? formatDate(row.first_booking_date, this.timeZone, this.locale)
        : "",
      lastBookingDate: row.last_booking_date?.toISOString() ?? "",
      lastBookingDateDisplay: row.last_booking_date
        ? formatDate(row.last_booking_date, this.timeZone, this.locale)
        : "",
    };

    const bookings = bookingRows.map((b) => ({
      id: String(b.id),
      date: b.start_time.toISOString(),
      dateDisplay: formatDate(b.start_time, this.timeZone, this.locale),
      time: formatTime(b.start_time, this.timeZone, this.locale, this.timeFormat),
      serviceName: b.service_name || "Deleted Event Type",
      status: b.status,
      paymentAmount: Number(b.payment_amount),
      currency: b.currency || "USD",
      currencySymbol: getCurrencySymbol(b.currency || "USD"),
      bookingUrl: `/bookings/${b.uid}`,
    }));

    return { client, bookings };
  }

  private getSortColumn(sortBy: ClientListSortBy): string {
    switch (sortBy) {
      case "name":
        return "name";
      case "email":
        return "email";
      case "totalSpent":
        return "total_spent";
      case "lastBookingDate":
        return "last_booking_date";
      default:
        return "last_booking_date";
    }
  }
}

export const getClientAggregationService = (user: ClientAggregationUser) =>
  new ClientAggregationService(user);
