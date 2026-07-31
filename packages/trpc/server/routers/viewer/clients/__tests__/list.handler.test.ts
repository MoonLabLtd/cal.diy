import type { PrismaClient } from "@calcom/prisma";
import { describe, expect, it, vi } from "vitest";
import type { TrpcSessionUser } from "../../../../types";
import { listHandler } from "../list.handler";

vi.mock("@calcom/prisma", () => ({}));

const mockUser = {
  id: 1,
  email: "host@example.com",
  name: "Host User",
  profile: { organizationId: null },
} as unknown as NonNullable<TrpcSessionUser>;

function createMockPrisma(emailPageRows: any[] = [], paymentRows: any[] = [], countRows: any[] = []) {
  const queryRaw = vi.fn().mockImplementation((query: any) => {
    const sql = String(query);
    if (sql.includes("COUNT(DISTINCT a.email)")) {
      return Promise.resolve(countRows.length > 0 ? countRows : [{ cnt: BigInt(0) }]);
    }
    if (sql.includes("GROUP BY a.email, p.currency")) {
      return Promise.resolve(paymentRows);
    }
    return Promise.resolve(emailPageRows);
  });

  return {
    $queryRaw: queryRaw,
  } as unknown as PrismaClient;
}

describe("listHandler", () => {
  it("returns empty list when no clients found", async () => {
    const prisma = createMockPrisma([], [], [{ cnt: BigInt(0) }]);
    const result = await listHandler({
      ctx: { user: mockUser, prisma },
      input: { limit: 50 },
    });

    expect(result.clients).toEqual([]);
    expect(result.totalCount).toBe(0);
    expect(result.nextCursor).toBeUndefined();
  });

  it("aggregates clients with per-currency breakdown", async () => {
    const emailRows = [
      {
        email: "client@example.com",
        name: "Client Name",
        total_bookings: BigInt(3),
        first_booking: new Date("2025-01-01"),
        last_booking: new Date("2025-07-01"),
      },
    ];
    const paymentRows = [
      {
        email: "client@example.com",
        total_spent_cents: BigInt(52500),
        currency: "usd",
      },
    ];

    const prisma = createMockPrisma(emailRows, paymentRows, [{ cnt: BigInt(1) }]);
    const result = await listHandler({
      ctx: { user: mockUser, prisma },
      input: { limit: 50 },
    });

    expect(result.clients).toHaveLength(1);
    expect(result.clients[0].email).toBe("client@example.com");
    expect(result.clients[0].totalBookings).toBe(3);
    expect(result.clients[0].totalSpentCents).toBe(52500);
    expect(result.clients[0].totalSpentPerCurrency).toEqual([{ currency: "usd", amount: 52500 }]);
    expect(result.totalCount).toBe(1);
  });

  it("supports pagination with nextCursor", async () => {
    const emailRows = Array.from({ length: 3 }, (_, i) => ({
      email: `client${i + 1}@example.com`,
      name: `Client ${i + 1}`,
      total_bookings: BigInt(1),
      first_booking: new Date("2025-01-01"),
      last_booking: new Date("2025-07-01"),
    }));

    const prisma = createMockPrisma(emailRows, [], [{ cnt: BigInt(3) }]);
    const result = await listHandler({
      ctx: { user: mockUser, prisma },
      input: { limit: 2 },
    });

    expect(result.clients).toHaveLength(2);
    expect(result.nextCursor).toBe("2");
    expect(result.totalCount).toBe(3);
  });

  it("filters by search query", async () => {
    const emailRows = [
      {
        email: "john@example.com",
        name: "John Doe",
        total_bookings: BigInt(2),
        first_booking: new Date("2025-01-01"),
        last_booking: new Date("2025-07-01"),
      },
    ];

    const prisma = createMockPrisma(emailRows, [], [{ cnt: BigInt(1) }]);
    const result = await listHandler({
      ctx: { user: mockUser, prisma },
      input: { limit: 50, search: "john" },
    });

    expect(result.clients).toHaveLength(1);
    expect(result.clients[0].email).toBe("john@example.com");
  });

  it("handles fallback name when attendee name is null", async () => {
    const emailRows = [
      {
        email: "nobody@example.com",
        name: null,
        total_bookings: BigInt(1),
        first_booking: new Date("2025-01-01"),
        last_booking: new Date("2025-07-01"),
      },
    ];

    const prisma = createMockPrisma(emailRows, [], [{ cnt: BigInt(1) }]);
    const result = await listHandler({
      ctx: { user: mockUser, prisma },
      input: { limit: 50 },
    });

    expect(result.clients).toHaveLength(1);
    expect(result.clients[0].name).toBe("nobody");
  });

  it("multi-currency client appears once per page, not split across currency rows", async () => {
    const emailRows = [
      {
        email: "multi@example.com",
        name: "Multi Currency",
        total_bookings: BigInt(3),
        first_booking: new Date("2025-01-01"),
        last_booking: new Date("2025-07-01"),
      },
    ];
    const paymentRows = [
      {
        email: "multi@example.com",
        total_spent_cents: BigInt(10000),
        currency: "usd",
      },
      {
        email: "multi@example.com",
        total_spent_cents: BigInt(5000),
        currency: "eur",
      },
    ];

    const prisma = createMockPrisma(emailRows, paymentRows, [{ cnt: BigInt(1) }]);
    const result = await listHandler({
      ctx: { user: mockUser, prisma },
      input: { limit: 50 },
    });

    expect(result.clients).toHaveLength(1);
    const client = result.clients[0];
    expect(client.email).toBe("multi@example.com");
    expect(client.totalSpentPerCurrency).toHaveLength(2);
    expect(client.totalSpentPerCurrency).toContainEqual({ currency: "usd", amount: 10000 });
    expect(client.totalSpentPerCurrency).toContainEqual({ currency: "eur", amount: 5000 });
    expect(client.totalSpentCents).toBe(15000);
  });

  it("multi-currency client is not split across pages", async () => {
    const emailRows = [
      {
        email: "a@example.com",
        name: "Client A",
        total_bookings: BigInt(1),
        first_booking: new Date("2025-06-01"),
        last_booking: new Date("2025-06-01"),
      },
      {
        email: "multi@example.com",
        name: "Multi Currency",
        total_bookings: BigInt(3),
        first_booking: new Date("2025-01-01"),
        last_booking: new Date("2025-07-01"),
      },
    ];
    const paymentRows = [
      {
        email: "multi@example.com",
        total_spent_cents: BigInt(10000),
        currency: "usd",
      },
      {
        email: "multi@example.com",
        total_spent_cents: BigInt(5000),
        currency: "eur",
      },
      {
        email: "a@example.com",
        total_spent_cents: BigInt(7500),
        currency: "usd",
      },
    ];

    const prisma = createMockPrisma(emailRows, paymentRows, [{ cnt: BigInt(2) }]);
    const result = await listHandler({
      ctx: { user: mockUser, prisma },
      input: { limit: 10 },
    });

    expect(result.clients).toHaveLength(2);
    expect(result.clients[0].email).toBe("a@example.com");
    expect(result.clients[1].email).toBe("multi@example.com");
    expect(result.clients[1].totalSpentPerCurrency).toHaveLength(2);
    expect(result.clients[1].totalSpentCents).toBe(15000);
  });
});
