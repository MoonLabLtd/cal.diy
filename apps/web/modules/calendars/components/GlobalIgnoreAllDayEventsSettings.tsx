"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import { trpc } from "@calcom/trpc/react";
import { SettingsToggle } from "@calcom/ui/components/form";
import { showToast } from "@calcom/ui/components/toast";

export const GlobalIgnoreAllDayEventsSettings = () => {
  const { t } = useLocale();
  const utils = trpc.useUtils();

  const query = trpc.viewer.calendars.getGlobalCalendarSettings.useQuery();

  const mutation = trpc.viewer.calendars.updateGlobalCalendarSettings.useMutation({
    onSuccess: () => {
      utils.viewer.calendars.getGlobalCalendarSettings.invalidate();
      showToast(t("saved"), "success");
    },
    onError: () => {
      showToast(t("error_updating_settings"), "error");
    },
  });

  return (
    <SettingsToggle
      toggleSwitchAtTheEnd={true}
      data-testid="ignore-all-day-events-global-toggle"
      title={t("ignore_all_day_events")}
      description={t("ignore_all_day_events_description")}
      checked={query.data?.ignoreAllDayEvents ?? false}
      disabled={query.isLoading || mutation.isPending}
      onCheckedChange={(checked) => {
        mutation.mutate({ ignoreAllDayEvents: checked });
      }}
    />
  );
};
