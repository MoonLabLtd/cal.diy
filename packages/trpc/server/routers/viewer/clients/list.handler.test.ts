import type { PrismaClient } from "@calcom/prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getClientListHandler } from "./list.handler";

vi.mock("@calcom/prisma/client", () => ({}));

describe("getClientListHandler", () => {
  const mockUser = {
    id: 1,
    email: "host@example.com",
    name: "Host User",
    profile: { organizationId: null },
  };

  const createMockPrisma = () => {
    const mockAttendee = {
      groupBy: vi.fn(),
      findMany: vi.fn(),
    };
    return {
      attendee: mockAttendee,
    } as unknown as PrismaClient;
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return empty list when no attendees found", async () => {
    const prisma = createMockPrisma();
    (prisma.attendee as any).groupBy.mockResolvedValue([]);
    (prisma.attendee as any).findMany.mockResolvedValue([]);

    const result = await getClientListHandler({
      ctx: { user: mockUser as any, prisma },
      input: { take: 20 },
    });

    expect(result.clients).toEqual([]);
    expect(result.totalCount).toBe(0);
    expect(result.nextCursor).toBeNull();
  });

  it("should group attendees by email and compute aggregates", async () => {
    const prisma = createMockPrisma();
    (prisma.attendee as any).groupBy.mockResolvedValue([
      { email: "client@example.com", _count: { email: 3 } },
    ]);
    (prisma.attendee as any).findMany.mockResolvedValue([
      {
        email: "client@example.com",
        name: "Client Name",
        booking: {
          id: 1,
          startTime: new Date("2024-01-01T10:00:00Z"),
          payment: [{ amount: 5000 }],
        },
      },
      {
        email: "client@example.com",
        name: null,
        booking: {
          id: 2,
          startTime: new Date("2024-06-15T10:00:00Z"),
          payment: [{ amount: 3000 }],
        },
      },
      {
        email: "client@example.com",
        name: null,
        booking: {
          id: 1,
          startTime: new Date("2024-01-01T10:00:00Z"),
          payment: [{ amount: 5000 }],
        },
      },
    ]);

    const result = await getClientListHandler({
      ctx: { user: mockUser as any, prisma },
      input: { take: 20 },
    });

    expect(result.clients).toHaveLength(1);
    expect(result.clients[0].email).toBe("client@example.com");
    expect(result.clients[0].name).toBe("Client Name");
    expect(result.clients[0].totalBookings).toBe(2);
    expect(result.clients[0].totalSpent).toBe(8000);
    expect(result.clients[0].firstBooking).toEqual(new Date("2024-01-01T10:00:00Z"));
    expect(result.clients[0].lastBooking).toEqual(new Date("2024-06-15T10:00:00Z"));
  });

  it("should filter by search term", async () => {
    const prisma = createMockPrisma();
    (prisma.attendee as any).groupBy.mockResolvedValue([]);
    (prisma.attendee as any).findMany.mockResolvedValue([]);

    const groupBySpy = vi.spyOn(prisma.attendee, "groupBy");

    await getClientListHandler({
      ctx: { user: mockUser as any, prisma },
      input: { search: "client", take: 20 },
    });

    expect(groupBySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: [
            { name: { contains: "client", mode: "insensitive" } },
            { email: { contains: "client", mode: "insensitive" } },
          ],
        }),
      })
    );
  });

  it("should sort clients by totalBookings ascending", async () => {
    const prisma = createMockPrisma();
    (prisma.attendee as any).groupBy.mockResolvedValue([
      { email: "a@test.com", _count: { email: 2 } },
      { email: "b@test.com", _count: { email: 1 } },
    ]);
    (prisma.attendee as any).findMany.mockResolvedValue([
      {
        email: "a@test.com",
        name: null,
        booking: { id: 1, startTime: new Date("2024-06-01"), payment: [] },
      },
      {
        email: "a@test.com",
        name: null,
        booking: { id: 2, startTime: new Date("2024-07-01"), payment: [] },
      },
      {
        email: "b@test.com",
        name: null,
        booking: { id: 3, startTime: new Date("2024-05-01"), payment: [] },
      },
    ]);

    const result = await getClientListHandler({
      ctx: { user: mockUser as any, prisma },
      input: { take: 20, sort: { key: "totalBookings", dir: "asc" } },
    });

    expect(result.clients).toHaveLength(2);
    expect(result.clients[0].email).toBe("b@test.com");
    expect(result.clients[1].email).toBe("a@test.com");
  });

  it("should handle cursor-based pagination", async () => {
    const prisma = createMockPrisma();
    (prisma.attendee as any).groupBy.mockResolvedValue([
      { email: "a@test.com", _count: { email: 1 } },
      { email: "b@test.com", _count: { email: 1 } },
      { email: "c@test.com", _count: { email: 1 } },
    ]);
    (prisma.attendee as any).findMany.mockResolvedValue([
      { email: "b@test.com", name: null, booking: { id: 2, startTime: new Date(), payment: [] } },
      { email: "c@test.com", name: null, booking: { id: 3, startTime: new Date(), payment: [] } },
    ]);

    const result = await getClientListHandler({
      ctx: { user: mockUser as any, prisma },
      input: { take: 2, cursor: "a@test.com" },
    });

    expect(result.clients).toHaveLength(2);
    expect(result.clients[0].email).toBe("b@test.com");
  });
});
