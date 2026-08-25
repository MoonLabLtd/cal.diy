import { describe, expect, it } from "vitest";
import { ZGetInputSchema } from "./get.schema";
import { ZListInputSchema } from "./list.schema";

describe("clients list schema", () => {
  it("applies defaults", () => {
    const parsed = ZListInputSchema.parse({});
    expect(parsed).toMatchObject({
      sortBy: "lastBookingDate",
      sortDirection: "desc",
      page: 1,
      pageSize: 20,
    });
  });

  it("bounds pageSize to 100", () => {
    expect(() => ZListInputSchema.parse({ pageSize: 500 })).toThrow();
  });

  it("rejects invalid sort keys", () => {
    expect(() => ZListInputSchema.parse({ sortBy: "totalBookings" })).toThrow();
  });

  it("rejects zero page", () => {
    expect(() => ZListInputSchema.parse({ page: 0 })).toThrow();
  });
});

describe("clients get schema", () => {
  it("accepts a valid email", () => {
    expect(ZGetInputSchema.parse({ email: "user@example.com" }).email).toBe("user@example.com");
  });

  it("rejects an invalid email", () => {
    expect(() => ZGetInputSchema.parse({ email: "not-an-email" })).toThrow();
  });
});
