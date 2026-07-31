import type { PrismaClient } from "@calcom/prisma";
import { describe, expect, it, vi } from "vitest";
import type { TrpcSessionUser } from "../../../../types";
import { getHandler } from "../get.handler";

vi.mock("@calcom/prisma", () => ({}));

const mockUser = {
  id: 1,
  email: "host@example.com",
  name: "Host User",
  profile: { organizationId: null },
} as unknown as NonNullable<TrpcSessionUser>;

function createMockPrisma(attendees: any[]) {
  const findMany = vi.fn().mockResolvedValue(attendees);
  return {
    attendee: {
      findMany,
    },
  } as unknown as PrismaClient;
}

describe("getHandler", () => {
  it("returns empty result when no attendees found", async () => {
    const prisma = createMockPrisma([]);
    const result = await getHandler({
      ctx: { user: mockUser, prisma },
      input: { email: "nonexistent@example.com" },
    });

    expect(result.email).toBe("nonexistent@example.com");
    expect(result.totalBookings).toBe(0);
    expect(result.totalSpentCents).toBe(0);
    expect(result.totalSpentPerCurrency).toEqual([]);
    expect(result.bookings).toEqual([]);
  });

  it("deduplicates bookings and aggregates payments filtering out refunded", async () => {
    const attendees = [
      {
        id: 1,
        email: "client@example.com",
        name: "Client Name",
        booking: {
          id: 101,
          uid: "bk-001",
          startTime: new Date("2025-07-01T10:00:00Z"),
          status: "ACCEPTED",
          eventType: { title: "60-Min Session" },
          payment: [
            { amount: 17500, currency: "usd", success: true, refunded: false },
            { amount: 17500, currency: "usd", success: true, refunded: true },
          ],
        },
      },
    ];

    const prisma = createMockPrisma(attendees);
    const result = await getHandler({
      ctx: { user: mockUser, prisma },
      input: { email: "client@example.com" },
    });

    expect(result.totalBookings).toBe(1);
    expect(result.totalSpentCents).toBe(17500);
    expect(result.totalSpentPerCurrency).toEqual([{ currency: "usd", amount: 17500 }]);
  });

  it("handles multi-currency payments", async () => {
    const attendees = [
      {
        id: 2,
        email: "multi@example.com",
        name: "Multi Currency",
        booking: {
          id: 201,
          uid: "bk-002",
          startTime: new Date("2025-07-01T10:00:00Z"),
          status: "ACCEPTED",
          eventType: { title: "Session 1" },
          payment: [{ amount: 10000, currency: "usd", success: true, refunded: false }],
        },
      },
      {
        id: 3,
        email: "multi@example.com",
        name: "Multi Currency",
        booking: {
          id: 202,
          uid: "bk-003",
          startTime: new Date("2025-07-02T10:00:00Z"),
          status: "ACCEPTED",
          eventType: { title: "Session 2" },
          payment: [{ amount: 5000, currency: "eur", success: true, refunded: false }],
        },
      },
    ];

    const prisma = createMockPrisma(attendees);
    const result = await getHandler({
      ctx: { user: mockUser, prisma },
      input: { email: "multi@example.com" },
    });

    expect(result.totalBookings).toBe(2);
    expect(result.totalSpentCents).toBe(15000);
    expect(result.totalSpentPerCurrency).toHaveLength(2);
    expect(result.totalSpentPerCurrency).toContainEqual({ currency: "usd", amount: 10000 });
    expect(result.totalSpentPerCurrency).toContainEqual({ currency: "eur", amount: 5000 });
  });

  it("sorts bookings by startTime descending", async () => {
    const attendees = [
      {
        id: 4,
        email: "sort@example.com",
        name: "Sort Test",
        booking: {
          id: 301,
          uid: "bk-301",
          startTime: new Date("2025-01-01T10:00:00Z"),
          status: "ACCEPTED",
          eventType: { title: "Old Session" },
          payment: [],
        },
      },
      {
        id: 5,
        email: "sort@example.com",
        name: "Sort Test",
        booking: {
          id: 302,
          uid: "bk-302",
          startTime: new Date("2025-06-01T10:00:00Z"),
          status: "ACCEPTED",
          eventType: { title: "New Session" },
          payment: [],
        },
      },
    ];

    const prisma = createMockPrisma(attendees);
    const result = await getHandler({
      ctx: { user: mockUser, prisma },
      input: { email: "sort@example.com" },
    });

    expect(result.bookings[0].uid).toBe("bk-302");
    expect(result.bookings[1].uid).toBe("bk-301");
  });

  it("returns $0 for bookings without payments", async () => {
    const attendees = [
      {
        id: 6,
        email: "free@example.com",
        name: "Free Client",
        booking: {
          id: 401,
          uid: "bk-401",
          startTime: new Date("2025-07-01T10:00:00Z"),
          status: "ACCEPTED",
          eventType: { title: "Free Event" },
          payment: [],
        },
      },
    ];

    const prisma = createMockPrisma(attendees);
    const result = await getHandler({
      ctx: { user: mockUser, prisma },
      input: { email: "free@example.com" },
    });

    expect(result.totalBookings).toBe(1);
    expect(result.totalSpentCents).toBe(0);
    expect(result.bookings[0].amountCents).toBeNull();
  });
});
