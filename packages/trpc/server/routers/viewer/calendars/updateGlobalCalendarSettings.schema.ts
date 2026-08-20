import { z } from "zod";

export const ZUpdateGlobalCalendarSettingsInputSchema = z.object({
  ignoreAllDayEvents: z.boolean(),
});

export type TUpdateGlobalCalendarSettingsInputSchema = z.infer<
  typeof ZUpdateGlobalCalendarSettingsInputSchema
>;
