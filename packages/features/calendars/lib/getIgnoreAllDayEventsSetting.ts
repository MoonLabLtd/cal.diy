import prisma from "@calcom/prisma";

/**
 * Determines whether all-day events should be ignored from availability checks.
 * 
 * Priority:
 * 1. If event type has an override setting, use that
 * 2. Otherwise, use the user's global setting
 * 
 * @param params - The parameters for determining the setting
 * @param params.userId - The user ID to check settings for
 * @param params.eventTypeId - Optional event type ID to check for override
 * @returns Whether all-day events should be ignored
 */
export async function getIgnoreAllDayEventsSetting(params: {
  userId: number;
  eventTypeId?: number | null;
}): Promise<boolean> {
  const { userId, eventTypeId } = params;

  // If event type is specified, check for override
  if (eventTypeId) {
    const eventType = await prisma.eventType.findUnique({
      where: { id: eventTypeId },
      select: { ignoreAllDayEventsOverride: true },
    });

    // If override is set, use it (null means use global default)
    if (eventType?.ignoreAllDayEventsOverride !== null && eventType?.ignoreAllDayEventsOverride !== undefined) {
      return eventType.ignoreAllDayEventsOverride;
    }
  }

  // Otherwise, use user's global setting
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { ignoreAllDayEvents: true },
  });

  return user?.ignoreAllDayEvents ?? false;
}
