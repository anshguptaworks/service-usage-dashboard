import { z } from "zod";

import {
  datesBetween,
  type Finding,
  type Snapshot,
  type SourceRow,
  type Usage,
} from "../../shared/usage.ts";

const identitySchema = z.object({
  date: z.iso.date(),
  service: z.string().trim().min(1).toLowerCase(),
  region: z.string().trim().min(1),
});

const count = z.int().nonnegative();

const countsSchema = z
  .object({ requests: count, errors: count })
  .refine(
    ({ errors, requests }) => errors <= requests,
    "Errors exceed requests",
  );

const latencySchema = z.number().nonnegative();
const costSchema = z.number();

interface Candidate {
  record: Usage;
  source: SourceRow;
}

const describeIssues = (error: z.ZodError) =>
  error.issues
    .map((issue) => [...issue.path, issue.message].join(" "))
    .join(", ");

export const normalizeUsage = (input: unknown): Snapshot => {
  if (!Array.isArray(input))
    throw new Error("Expected an array of usage records");

  const findings: Finding[] = [];
  const candidates: Candidate[] = [];
  const seen = new Set<string>();
  const services = new Set<string>();
  const dates = new Set<string>();
  const present = new Set<string>();

  for (const [index, raw] of input.entries()) {
    const source: SourceRow = { line: index + 1, raw };
    const identity = identitySchema.safeParse(raw);

    if (!identity.success) {
      findings.push({
        message: describeIssues(identity.error),
        action: "Excluded row",
        rows: [source],
      });
      continue;
    }

    // A rejected measurement still establishes an expected service-day.
    const { date, service, region } = identity.data;
    dates.add(date);
    services.add(service);
    present.add(date + service);

    const report = (message: string, action: string) =>
      findings.push({ message, action, date, service, rows: [source] });
    const counts = countsSchema.safeParse(raw);

    if (!counts.success) {
      report(describeIssues(counts.error), "Excluded row");
      continue;
    }

    const fingerprint = JSON.stringify(raw, Object.keys(raw).sort());
    if (seen.has(fingerprint)) {
      report("Exact duplicate", "Counted once");
      continue;
    }
    seen.add(fingerprint);

    const latency = latencySchema.safeParse(raw.p95_ms);
    const cost = costSchema.safeParse(raw.cost_usd);

    if (!latency.success)
      report(
        raw.p95_ms == null ? "Missing latency" : "Invalid latency",
        "Kept counts, omitted latency",
      );
    if (!cost.success) report("Invalid cost", "Kept counts, omitted cost");
    else if (cost.data < 0)
      report("Negative cost", "Kept signed value for review");

    candidates.push({
      record: {
        date,
        service,
        region,
        ...counts.data,
        p95_ms: latency.data ?? null,
        cost_usd: cost.data ?? null,
      },
      source,
    });
  }

  const records = resolveConflicts(candidates, findings);
  const sortedDates = [...dates].sort();
  const start = sortedDates[0] ?? "";
  const end = sortedDates.at(-1) ?? "";

  for (const date of datesBetween(start, end)) {
    for (const service of services) {
      if (!present.has(date + service)) {
        findings.push({
          date,
          service,
          message: "Missing service-day",
          action: "Left a gap in totals and trends",
          rows: [],
        });
      }
    }
  }

  return { records, findings, services: [...services].sort(), start, end };
};

const resolveConflicts = (candidates: Candidate[], findings: Finding[]) => {
  const groups = Map.groupBy(candidates, ({ record }) =>
    JSON.stringify([record.date, record.service, record.region]),
  );
  const records: Usage[] = [];

  for (const group of groups.values()) {
    const { record } = group[0];
    if (group.length === 1) {
      records.push(record);
      continue;
    }

    // Conflicting rows have no trusted priority, so keep every candidate for review.
    findings.push({
      date: record.date,
      service: record.service,
      message: "Conflicting service records",
      action: `Excluded ${group.length} rows`,
      rows: group.map((item) => item.source),
    });
  }

  return records;
};
