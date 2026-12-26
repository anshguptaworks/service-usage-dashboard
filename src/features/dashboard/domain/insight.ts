import type { Usage } from "../../../../shared/usage.ts";
import { filterUsage, summarize } from "./metrics";

export const DAYS_PER_WEEK = 7;
export const COMPARISON_DAYS = DAYS_PER_WEEK * 2;

export const compareWeeks = (
  rows: Usage[],
  dates: string[],
  services: string[],
) => {
  if (dates.length < COMPARISON_DAYS)
    return { skipped: services, worst: undefined };

  // Anchor both windows to calendar dates so missing rows cannot shift a week.
  const comparisonDates = dates.slice(-COMPARISON_DAYS);
  const previousRange = {
    start: comparisonDates[0],
    end: comparisonDates[DAYS_PER_WEEK - 1],
  };
  const currentRange = {
    start: comparisonDates[DAYS_PER_WEEK],
    end: comparisonDates[COMPARISON_DAYS - 1],
  };

  const byService = Map.groupBy(rows, (row) => row.service);
  const skipped: string[] = [];
  const changes = [];

  for (const service of services) {
    const observations = byService.get(service) ?? [];
    const previous = summarize(filterUsage(observations, previousRange));
    const current = summarize(filterUsage(observations, currentRange));

    if (
      previous.days !== DAYS_PER_WEEK ||
      current.days !== DAYS_PER_WEEK ||
      previous.rate === null ||
      current.rate === null
    ) {
      skipped.push(service);
      continue;
    }

    const delta = current.rate - previous.rate;
    if (delta > 0)
      changes.push({
        service,
        previous,
        current,
        delta,
        previousRange,
        currentRange,
      });
  }

  const worst = changes.sort((a, b) => b.delta - a.delta).at(0);

  return { skipped, worst };
};
