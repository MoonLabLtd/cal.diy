import type { EventBusyDate } from "@calcom/types/Calendar";

/**
 * Determines if an event is an all-day event based on its start/end times
 * 
 * All-day events typically have:
 * - Start and end times at midnight (00:00:00)
 * - Duration of exactly 24 hours or multiples thereof
 * - Date-only format in some APIs
 * 
 * @param event - The event to check
 * @returns Whether the event appears to be an all-day event
 */
export function isAllDayEvent(event: EventBusyDate): boolean {
  const start = new Date(event.start);
  const end = new Date(event.end);
  
  // Check if times are at midnight
  const startIsMidnight = start.getHours() === 0 && start.getMinutes() === 0 && start.getSeconds() === 0;
  const endIsMidnight = end.getHours() === 0 && end.getMinutes() === 0 && end.getSeconds() === 0;
  
  // Check if duration is a multiple of 24 hours
  const durationMs = end.getTime() - start.getTime();
  const oneDayMs = 24 * 60 * 60 * 1000;
  const durationIsMultipleOfDay = durationMs % oneDayMs === 0;
  
  return startIsMidnight && endIsMidnight && durationIsMultipleOfDay;
}

/**
 * Filters out all-day events from a list of busy times
 * 
 * @param events - Array of events to filter
 * @param ignoreAllDayEvents - Whether to filter out all-day events
 * @returns Filtered array of events
 */
export function filterAllDayEvents(
  events: EventBusyDate[],
  ignoreAllDayEvents?: boolean
): EventBusyDate[] {
  if (!ignoreAllDayEvents) {
    return events;
  }
  
  return events.filter((event) => !isAllDayEvent(event));
}
