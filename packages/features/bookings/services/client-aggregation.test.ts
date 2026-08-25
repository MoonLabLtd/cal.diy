import { prisma } from "@calcom/prisma";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ClientAggregationService } from "./client-aggregation";

vi.mock("@calcom/prisma", () => ({
  prisma: {
    $queryRaw: vi.fn(),
  },
}));

const mockedQueryRaw = vi.mocked(prisma.$queryRaw);

const user = {
  id: 7,
  email: "host@example.com",
  locale: "en",
  timeZone: "UTC",
  timeFormat: 12,
};

const listRow = {
  email_key: "client@example.com",
  email: "client@example.com",
  name: "Client Name",
  total_bookings: 5,
  total_spent: 1250,
  currency: "USD",
  first_booking_date: new Date("2024-01-01T10:00:00Z"),
  last_booking_date: new Date("2024-06-18T10:00:00Z"),
};

const countRow = { count: 1n };

describe("ClientAggregationService", () => {
  beforeEach(() => {
    mockedQueryRaw.mockReset();
  });

  it("maps raw list rows into client items with display formatting", async () => {
    mockedQueryRaw.mockImplementationOnce(async () => [listRow]);
    mockedQueryRaw.mockImplementationOnce(async () => [countRow]);

    const service = new ClientAggregationService(user);
    const result = await service.list({ page: 1, pageSize: 20 });

    expect(mockedQueryRaw).toHaveBeenCalledTimes(2);
    expect(result.clients).toHaveLength(1);
    expect(result.clients[0]).toMatchObject({
      email: "client@example.com",
      name: "Client Name",
      totalBookings: 5,
      totalSpent: 1250,
      currency: "USD",
      currencySymbol: "$",
      lastBookingDateDisplay: "Jun 18, 2024",
    });
    expect(result.pagination).toMatchObject({
      totalClients: 1,
      totalPages: 1,
      hasPreviousPage: false,
      hasNextPage: false,
    });
  });

  it("binds the authenticated userId as a query parameter (never interpolated)", async () => {
    mockedQueryRaw.mockImplementationOnce(async (_template: TemplateStringsArray, ...values: unknown[]) => {
      expect(values).toContain(7);
      return [listRow];
    });
    mockedQueryRaw.mockImplementationOnce(async () => [countRow]);

    const service = new ClientAggregationService(user);
    await service.list({ page: 1, pageSize: 20 });
  });

  it("binds the search term as a query parameter", async () => {
    mockedQueryRaw.mockImplementationOnce(async (_template: TemplateStringsArray, ...values: unknown[]) => {
      expect(JSON.stringify(values)).toContain("jordan");
      return [listRow];
    });
    mockedQueryRaw.mockImplementationOnce(async () => [countRow]);

    const service = new ClientAggregationService(user);
    await service.list({ search: "jordan", page: 1, pageSize: 20 });
  });

  it("clamps the pageSize within valid bounds", async () => {
    mockedQueryRaw.mockImplementationOnce(async () => [listRow]);
    mockedQueryRaw.mockImplementationOnce(async () => [{ count: 3n }]);

    const service = new ClientAggregationService(user);
    const result = await service.list({ pageSize: 1000 });

    expect(result.pagination.pageSize).toBe(100);
  });

  it("returns an empty client when the email has no bookings under scope", async () => {
    mockedQueryRaw.mockImplementationOnce(async () => []);

    const service = new ClientAggregationService(user);
    const result = await service.get("nobody@example.com");

    expect(result.client.totalBookings).toBe(0);
    expect(result.bookings).toHaveLength(0);
  });

  it("aggregates the get() header spend from the deduplicated booking set (no cartesian join)", async () => {
    mockedQueryRaw.mockImplementationOnce(async (template: TemplateStringsArray) => {
      const sql = template.join("");
      expect(sql).toContain("client_booking cb");
      expect(sql).not.toContain("JOIN attendee_booking");
      return [
        {
          email: "client@example.com",
          name: "Client Name",
          total_bookings: 3,
          total_spent: 267,
          currency: "USD",
          first_booking_date: new Date("2024-01-01T10:00:00Z"),
          last_booking_date: new Date("2024-06-18T10:00:00Z"),
        },
      ];
    });
    mockedQueryRaw.mockImplementationOnce(async () => []);

    const service = new ClientAggregationService(user);
    const result = await service.get("client@example.com");

    expect(result.client.totalSpent).toBe(267);
    expect(result.client.totalBookings).toBe(3);
    expect(mockedQueryRaw).toHaveBeenCalledTimes(2);
  });
});
