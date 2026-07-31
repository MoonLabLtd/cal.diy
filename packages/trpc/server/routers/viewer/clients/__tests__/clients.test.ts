import { beforeEach, describe, expect, it, vi } from "vitest";
import { getHandler } from "../get.handler";
import { listHandler } from "../list.handler";

const mockAttendeeFindMany = vi.fn();
const mockPrisma = {
  attendee: {
    findMany: mockAttendeeFindMany,
  },
};

vi.mock("@calcom/prisma", () => ({
  prisma: mockPrisma,
}));

describe("listHandler", () => {
  const mockUser = {
    id: 1,
    email: "host@example.com",
    name: "Host User",
    profile: {
      organizationId: null,
    },
  } as any;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return clients list with aggregated data", async () => {
    mockAttendeeFindMany.mockResolvedValue([
      {
        email: "client@example.com",
        name: "Client One",
        bookingId: 1,
        booking: {
          startTime: new Date("2025-07-28"),
          payment: [{ amount: 17500 }],
        },
      },
      {
        email: "client@example.com",
        name: "Client One",
        bookingId: 2,
        booking: {
          startTime: new Date("2025-06-15"),
          payment: [{ amount: 7500 }],
        },
      },
    ]);

    const result = await listHandler({
      ctx: { user: mockUser },
      input: { limit: 50, cursor: 0 },
    });

    expect(result.clients).toHaveLength(1);
    expect(result.clients[0].email).toBe("client@example.com");
    expect(result.clients[0].totalBookings).toBe(2);
    expect(result.clients[0].totalSpent).toBe(25000);
    expect(result.total).toBe(1);
  });

  it("should handle empty results", async () => {
    mockAttendeeFindMany.mockResolvedValue([]);

    const result = await listHandler({
      ctx: { user: mockUser },
      input: { limit: 50, cursor: 0 },
    });

    expect(result.clients).toHaveLength(0);
    expect(result.total).toBe(0);
    expect(result.nextCursor).toBeNull();
  });

  it("should propagate search parameter", async () => {
    mockAttendeeFindMany.mockResolvedValue([]);

    await listHandler({
      ctx: { user: mockUser },
      input: { limit: 50, cursor: 0, search: "client" },
    });

    expect(mockAttendeeFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: expect.arrayContaining([
            expect.objectContaining({ name: expect.objectContaining({ contains: "client" }) }),
          ]),
        }),
      })
    );
  });

  it("should fall back to email prefix when name is null", async () => {
    mockAttendeeFindMany.mockResolvedValue([
      {
        email: "anon@example.com",
        name: null,
        bookingId: 1,
        booking: {
          startTime: new Date("2025-01-01"),
          payment: [],
        },
      },
    ]);

    const result = await listHandler({
      ctx: { user: mockUser },
      input: { limit: 50, cursor: 0 },
    });

    expect(result.clients[0].name).toBe("anon");
  });

  it("should deduplicate by booking ID", async () => {
    mockAttendeeFindMany.mockResolvedValue([
      {
        email: "dup@example.com",
        name: "Dup Client",
        bookingId: 1,
        booking: {
          startTime: new Date("2025-01-01"),
          payment: [{ amount: 10000 }],
        },
      },
      {
        email: "dup@example.com",
        name: "Dup Client",
        bookingId: 1,
        booking: {
          startTime: new Date("2025-01-01"),
          payment: [{ amount: 10000 }],
        },
      },
    ]);

    const result = await listHandler({
      ctx: { user: mockUser },
      input: { limit: 50, cursor: 0 },
    });

    expect(result.clients[0].totalBookings).toBe(1);
    expect(result.clients[0].totalSpent).toBe(10000);
  });
});

describe("getHandler", () => {
  const mockUser = {
    id: 1,
    email: "host@example.com",
    name: "Host User",
    profile: {
      organizationId: null,
    },
  } as any;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return client details with bookings", async () => {
    mockAttendeeFindMany.mockResolvedValue([
      {
        name: "Client One",
        email: "client@example.com",
        booking: {
          id: 1,
          uid: "bkA7x2Kp",
          startTime: new Date("2025-07-28T10:00:00"),
          title: "Coaching Session",
          status: "ACCEPTED",
          eventType: { title: "60-Min Coaching Session" },
          payment: [{ amount: 17500 }],
        },
      },
    ]);

    const result = await getHandler({
      ctx: { user: mockUser },
      input: { email: "client@example.com" },
    });

    expect(result.client.email).toBe("client@example.com");
    expect(result.client.totalBookings).toBe(1);
    expect(result.client.totalSpent).toBe(17500);
    expect(result.bookings).toHaveLength(1);
    expect(result.bookings[0].uid).toBe("bkA7x2Kp");
  });

  it("should throw NOT_FOUND for unknown client", async () => {
    mockAttendeeFindMany.mockResolvedValue([]);

    await expect(
      getHandler({
        ctx: { user: mockUser },
        input: { email: "unknown@example.com" },
      })
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("should handle zero spend bookings", async () => {
    mockAttendeeFindMany.mockResolvedValue([
      {
        name: "Free Client",
        email: "free@example.com",
        booking: {
          id: 2,
          uid: "bkFree1",
          startTime: new Date("2025-06-01T10:00:00"),
          title: "Free Consultation",
          status: "ACCEPTED",
          eventType: { title: "Intake Consultation" },
          payment: [],
        },
      },
    ]);

    const result = await getHandler({
      ctx: { user: mockUser },
      input: { email: "free@example.com" },
    });

    expect(result.client.totalSpent).toBe(0);
    expect(result.bookings[0].amount).toBe(0);
  });

  it("should deduplicate bookings with multiple attendee rows", async () => {
    mockAttendeeFindMany.mockResolvedValue([
      {
        name: "Dup",
        email: "dup@example.com",
        booking: {
          id: 1,
          uid: "bkDup1",
          startTime: new Date("2025-01-01"),
          title: "Session",
          status: "ACCEPTED",
          eventType: { title: "Coaching" },
          payment: [{ amount: 10000 }],
        },
      },
      {
        name: "Dup",
        email: "dup@example.com",
        booking: {
          id: 1,
          uid: "bkDup1",
          startTime: new Date("2025-01-01"),
          title: "Session",
          status: "ACCEPTED",
          eventType: { title: "Coaching" },
          payment: [{ amount: 10000 }],
        },
      },
    ]);

    const result = await getHandler({
      ctx: { user: mockUser },
      input: { email: "dup@example.com" },
    });

    expect(result.bookings).toHaveLength(1);
    expect(result.bookings[0].amount).toBe(10000);
  });
});