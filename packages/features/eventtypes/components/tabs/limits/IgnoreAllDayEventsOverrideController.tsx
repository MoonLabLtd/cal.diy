import { useLocale } from "@calcom/lib/hooks/useLocale";
import { Select, Label } from "@calcom/ui/components/form";
import { LearnMoreLink } from "@calcom/features/eventtypes/components/LearnMoreLink";
import { Controller } from "react-hook-form";

export type IgnoreAllDayEventsOverride = "global" | "ignore" | "include";

const OVERRIDE_OPTIONS: { value: IgnoreAllDayEventsOverride; i18nKey: string }[] = [
  { value: "global", i18nKey: "ignore_all_day_events_use_global" },
  { value: "ignore", i18nKey: "ignore_all_day_events_always_ignore" },
  { value: "include", i18nKey: "ignore_all_day_events_always_include" },
];

export default function IgnoreAllDayEventsOverrideController() {
  const { t } = useLocale();

  const options = OVERRIDE_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.i18nKey),
  }));

  return (
    <div
      className="border-subtle mt-6 rounded-lg border py-6 px-4 sm:px-6"
      data-testid="ignore-all-day-events-override">
      <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex-1">
          <Label
            htmlFor="ignoreAllDayEventsOverride"
            className="text-emphasis text-base font-semibold leading-none">
            {t("ignore_all_day_events_event_type")}
          </Label>
          <p className="text-default -mt-1.5 text-sm leading-normal">
            <LearnMoreLink
              t={t}
              i18nKey="ignore_all_day_events_override_description"
              href="https://cal.com/help/event-types/ignore-all-day-events"
            />
          </p>
        </div>
        <div className="w-full sm:w-auto sm:min-w-[260px]">
          <Controller
            name="metadata"
            render={({ field: { onChange, value } }) => {
              const currentOverride: IgnoreAllDayEventsOverride = value?.ignoreAllDayEvents ?? "global";
              return (
                <Select
                  id="ignoreAllDayEventsOverride"
                  data-testid="ignore-all-day-events-override-select"
                  options={options}
                  isSearchable={false}
                  value={options.find((option) => option.value === currentOverride)}
                  onChange={(option) => {
                    if (!option) return;
                    onChange({
                      ...(value ?? {}),
                      ignoreAllDayEvents: option.value,
                    });
                  }}
                />
              );
            }}
          />
        </div>
      </div>
    </div>
  );
}
