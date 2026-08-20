import { describe, expect, it } from "vitest";

import type { EventBusyDate } from "@calcom/types/Calendar";

import { filterAllDayEvents, resolveIgnoreAllDayEvents } from "./ignoreAllDayEvents";

describe("resolveIgnoreAllDayEvents", () => {
  it("resolves 'global' override to the global setting when it is on", () => {
    expect(
      resolveIgnoreAllDayEvents({ globalIgnoreAllDayEvents: true, eventTypeOverride: "global" })
    ).toEqual({ effective: true, source: "global" });
  });

  it("resolves 'global' override to the global setting when it is off", () => {
    expect(
      resolveIgnoreAllDayEvents({ globalIgnoreAllDayEvents: false, eventTypeOverride: "global" })
    ).toEqual({ effective: false, source: "global" });
  });

  it("resolves a missing override to the global setting", () => {
    expect(
      resolveIgnoreAllDayEvents({ globalIgnoreAllDayEvents: true, eventTypeOverride: undefined })
    ).toEqual({ effective: true, source: "global" });
  });

  it("defaults to not ignoring when both the global setting and override are absent", () => {
    expect(
      resolveIgnoreAllDayEvents({ globalIgnoreAllDayEvents: undefined, eventTypeOverride: undefined })
    ).toEqual({ effective: false, source: "global" });
  });

  it("'ignore' override wins even when the global setting is off", () => {
    expect(
      resolveIgnoreAllDayEvents({ globalIgnoreAllDayEvents: false, eventTypeOverride: "ignore" })
    ).toEqual({ effective: true, source: "event-type" });
  });

  it("'include' override wins even when the global setting is on", () => {
    expect(
      resolveIgnoreAllDayEvents({ globalIgnoreAllDayEvents: true, eventTypeOverride: "include" })
    ).toEqual({ effective: false, source: "event-type" });
  });
});

describe("filterAllDayEvents", () => {
  const busyDates: EventBusyDate[] = [
    { start: "2025-01-01T09:00:00Z", end: "2025-01-01T10:00:00Z" },
    { start: "2025-01-01T00:00:00Z", end: "2025-01-02T00:00:00Z", isAllDay: true },
    { start: "2025-01-03T11:00:00Z", end: "2025-01-03T12:00:00Z", isAllDay: false },
  ];

  it("returns busy dates unchanged when not ignoring all-day events", () => {
    expect(filterAllDayEvents(busyDates, false)).toEqual(busyDates);
  });

  it("removes only all-day busy dates when ignoring all-day events", () => {
    expect(filterAllDayEvents(busyDates, true)).toEqual([busyDates[0], busyDates[2]]);
  });

  it("is stateless and returns a new array without mutating the input", () => {
    const input = [...busyDates];
    const result = filterAllDayEvents(input, true);
    expect(result).not.toBe(input);
    expect(input).toHaveLength(3);
  });
});
