import {
  datesBetween,
  type DateRange,
  type Usage,
} from "../../../../shared/usage.ts";

export const METRIC_LABELS = {
  rate: "Error rate",
  requests: "Requests",
  errors: "Errors",
  latency: "Daily P95",
} as const;

export type Metric = keyof typeof METRIC_LABELS;

export const filterUsage = (
  records: Usage[],
  { start, end }: DateRange,
  service = "",
) =>
  records.filter(
    (row) =>
      row.date >= start &&
      row.date <= end &&
      (!service || row.service === service),
  );

const median = (values: number[]) => {
  if (!values.length) return null;

  const sorted = values.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
};

export const summarize = (rows: Usage[]) => {
  const requests = rows.reduce((sum, row) => sum + row.requests, 0);
  const errors = rows.reduce((sum, row) => sum + row.errors, 0);
  const latencies = rows.flatMap((row) =>
    row.p95_ms === null ? [] : [row.p95_ms],
  );

  return {
    requests: rows.length ? requests : null,
    errors: rows.length ? errors : null,
    rate: requests ? (errors * 100) / requests : null,
    latency: median(latencies),
    samples: latencies.length,
    days: new Set(rows.map((row) => row.date)).size,
  };
};

export const buildReport = (
  rows: Usage[],
  range: DateRange,
  services: string[],
) => {
  const dates = datesBetween(range.start, range.end);
  const byDate = Map.groupBy(rows, (row) => row.date);
  const byService = Map.groupBy(rows, (row) => row.service);

  const daily = dates.map((date) => {
    const observations = byDate.get(date) ?? [];
    const observed = new Set(observations.map((row) => row.service)).size;

    return {
      date,
      ...summarize(observations),
      partial: observed < services.length,
    };
  });

  const table = services.map((service) => {
    const group = byService.get(service) ?? [];

    return { service, region: group[0]?.region, ...summarize(group) };
  });

  return {
    daily,
    table,
    total: summarize(rows),
    coverage: table.reduce((sum, item) => sum + item.days, 0),
    expected: dates.length * services.length,
  };
};

export type Report = ReturnType<typeof buildReport>;
export type ServiceSummary = Report["table"][number];
