import type { EventBusyDate } from "@calcom/types/Calendar";
import type { IgnoreAllDayEventsOverride } from "@calcom/prisma/zod-utils";

export type IgnoreAllDayEventsPolicy = {
  /**
   * Whether all-day events are excluded from availability conflict checks.
   */
  effective: boolean;
  /**
   * Where the effective value comes from: the user-level global default or a
   * per-event-type override.
   */
  source: "global" | "event-type";
};

/**
 * Resolves the effective "ignore all-day events" policy for an availability check.
 *
 * Precedence (per-event-type override wins over the global default):
 * - "ignore"       → ignore, regardless of the global setting
 * - "include"      → include, regardless of the global setting
 * - "global" / undefined → use the user-level global setting
 * - missing global setting → default to `false` (preserves current behavior)
 */
export function resolveIgnoreAllDayEvents({
  globalIgnoreAllDayEvents,
  eventTypeOverride,
}: {
  globalIgnoreAllDayEvents?: boolean | null;
  eventTypeOverride?: IgnoreAllDayEventsOverride | null;
}): IgnoreAllDayEventsPolicy {
  if (eventTypeOverride === "ignore") {
    return { effective: true, source: "event-type" };
  }
  if (eventTypeOverride === "include") {
    return { effective: false, source: "event-type" };
  }
  return { effective: globalIgnoreAllDayEvents === true, source: "global" };
}

/**
 * Removes all-day events from a list of busy dates when the effective policy is to
 * ignore them. Falls back to the raw busy times when `effective` is false so that
 * default behavior is byte-identical to previous releases. This is a stateless,
 * in-memory filter that is safe to run concurrently.
 */
export function filterAllDayEvents<T extends EventBusyDate>(
  busyDates: T[],
  effectiveIgnoreAllDay: boolean
): T[] {
  if (!effectiveIgnoreAllDay) {
    return busyDates;
  }
  return busyDates.filter((busyDate) => busyDate.isAllDay !== true);
}
