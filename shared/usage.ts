export interface DateRange {
  start: string;
  end: string;
}

export interface Usage {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number | null;
}

export interface SourceRow {
  line: number;
  raw: unknown;
}

export interface Finding {
  message: string;
  action: string;
  date?: string;
  service?: string;
  rows: SourceRow[];
}

export interface Snapshot extends DateRange {
  records: Usage[];
  findings: Finding[];
  services: string[];
}

const DAY_MS = 86_400_000;

export const datesBetween = (start: string, end: string) => {
  const dates: string[] = [];
  const last = Date.parse(end);

  // Calendar dates stay in UTC across local time zones and daylight saving changes.
  for (
    let timestamp = Date.parse(start);
    timestamp <= last;
    timestamp += DAY_MS
  ) {
    dates.push(new Date(timestamp).toISOString().slice(0, 10));
  }

  return dates;
};
