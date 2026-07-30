import type { PrismaClient } from "@calcom/prisma/client";
import { TRPCError } from "@trpc/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getClientDetailHandler } from "./get.handler";

vi.mock("@calcom/prisma/client", () => ({}));

describe("getClientDetailHandler", () => {
  const mockUser = {
    id: 1,
    email: "host@example.com",
    name: "Host User",
    profile: { organizationId: null },
  };

  const createMockPrisma = () => {
    return {
      attendee: {
        findMany: vi.fn(),
      },
    } as unknown as PrismaClient;
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should throw NOT_FOUND when client does not exist", async () => {
    const prisma = createMockPrisma();
    (prisma.attendee as any).findMany.mockResolvedValue([]);

    await expect(
      getClientDetailHandler({
        ctx: { user: mockUser as any, prisma },
        input: { email: "nonexistent@example.com" },
      })
    ).rejects.toThrow(TRPCError);
  });

  it("should return client detail with aggregated metrics", async () => {
    const prisma = createMockPrisma();
    (prisma.attendee as any).findMany.mockResolvedValue([
      {
        email: "client@example.com",
        name: "Client Name",
        booking: {
          uid: "booking-1",
          title: "30min Meeting",
          startTime: new Date("2024-01-01T10:00:00Z"),
          endTime: new Date("2024-01-01T10:30:00Z"),
          status: "ACCEPTED",
          payment: [{ amount: 5000 }],
          eventType: { title: "30min Meeting" },
        },
      },
      {
        email: "client@example.com",
        name: null,
        booking: {
          uid: "booking-2",
          title: "60min Meeting",
          startTime: new Date("2024-06-15T14:00:00Z"),
          endTime: new Date("2024-06-15T15:00:00Z"),
          status: "ACCEPTED",
          payment: [{ amount: 10000 }],
          eventType: { title: "60min Meeting" },
        },
      },
    ]);

    const result = await getClientDetailHandler({
      ctx: { user: mockUser as any, prisma },
      input: { email: "client@example.com" },
    });

    expect(result.email).toBe("client@example.com");
    expect(result.name).toBe("Client Name");
    expect(result.totalBookings).toBe(2);
    expect(result.totalSpent).toBe(15000);
    expect(result.firstBooking).toEqual(new Date("2024-01-01T10:00:00Z"));
    expect(result.lastBooking).toEqual(new Date("2024-06-15T14:00:00Z"));
    expect(result.bookings).toHaveLength(2);
    expect(result.bookings[0].uid).toBe("booking-2");
    expect(result.bookings[1].uid).toBe("booking-1");
  });

  it("should deduplicate bookings by uid", async () => {
    const prisma = createMockPrisma();
    (prisma.attendee as any).findMany.mockResolvedValue([
      {
        email: "client@example.com",
        name: "Client Name",
        booking: {
          uid: "booking-1",
          title: "Meeting",
          startTime: new Date("2024-01-01T10:00:00Z"),
          endTime: new Date("2024-01-01T10:30:00Z"),
          status: "ACCEPTED",
          payment: [{ amount: 5000 }],
          eventType: { title: "Meeting" },
        },
      },
      {
        email: "client@example.com",
        name: null,
        booking: {
          uid: "booking-1",
          title: "Meeting",
          startTime: new Date("2024-01-01T10:00:00Z"),
          endTime: new Date("2024-01-01T10:30:00Z"),
          status: "ACCEPTED",
          payment: [{ amount: 5000 }],
          eventType: { title: "Meeting" },
        },
      },
    ]);

    const result = await getClientDetailHandler({
      ctx: { user: mockUser as any, prisma },
      input: { email: "client@example.com" },
    });

    expect(result.bookings).toHaveLength(1);
  });

  it("should handle client with no name on any attendee record", async () => {
    const prisma = createMockPrisma();
    (prisma.attendee as any).findMany.mockResolvedValue([
      {
        email: "client@example.com",
        name: null,
        booking: {
          uid: "booking-1",
          title: "Meeting",
          startTime: new Date("2024-01-01T10:00:00Z"),
          endTime: new Date("2024-01-01T10:30:00Z"),
          status: "ACCEPTED",
          payment: [],
          eventType: { title: "Meeting" },
        },
      },
    ]);

    const result = await getClientDetailHandler({
      ctx: { user: mockUser as any, prisma },
      input: { email: "client@example.com" },
    });

    expect(result.name).toBeNull();
    expect(result.totalBookings).toBe(1);
    expect(result.totalSpent).toBe(0);
  });
});
