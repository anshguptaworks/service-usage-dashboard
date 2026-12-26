import { readFileSync } from "node:fs";
import { once } from "node:events";
import { expect, it, vi } from "vitest";

import { fetchUsage } from "../src/features/dashboard/api/fetchUsage";
import { normalizeUsage } from "../server/usage/normalizeUsage.ts";
import { createApp } from "../server/app.ts";
import { datesBetween, type Usage } from "../shared/usage.ts";
import {
  summarize,
  filterUsage,
  buildReport,
} from "../src/features/dashboard/domain/metrics";
import { compareWeeks } from "../src/features/dashboard/domain/insight";

const sample: Usage = {
  date: "2026-10-01",
  service: "demo",
  region: "eu-west-1",
  requests: 100,
  errors: 2,
  p95_ms: 30,
  cost_usd: 3,
};
const data = normalizeUsage(
  JSON.parse(readFileSync("data/service-usage.json", "utf8")),
);
const dates = datesBetween(data.start, data.end);

it("collapses exact repeats before quarantining all conflicting entries", () => {
  const other = { ...sample, service: "Demo", requests: 125 };
  const result = normalizeUsage([sample, sample, other]);
  expect(result.records).toEqual([]);
  expect(result.findings.map((f) => f.rows.map((r) => r.line))).toEqual([
    [2],
    [1, 3],
  ]);
});

it("keeps valid counts for missing latency and signed costs", () => {
  const { records, findings } = normalizeUsage([
    { ...sample, p95_ms: null, cost_usd: -5 },
  ]);
  expect(records[0].cost_usd).toBe(-5);
  expect(findings).toHaveLength(2);
  expect(summarize(records)).toMatchObject({ rate: 2, latency: null });
});

it("reports malformed rows, impossible counts and invalid dates", () => {
  const result = normalizeUsage([
    {},
    null,
    { ...sample, errors: 101 },
    { ...sample, date: "2026-02-30" },
    { ...sample, requests: -1 },
  ]);
  expect(result.records).toEqual([]);
  expect(result.findings).toHaveLength(5);
});

it("weights rates by traffic and takes the median of observed latencies", () => {
  expect(
    summarize([sample, { ...sample, requests: 900, errors: 8, p95_ms: 50 }]),
  ).toMatchObject({ rate: 1, latency: 40 });
});

it("distinguishes missing data, zero traffic and zero errors", () => {
  expect(summarize([])).toMatchObject({
    requests: null,
    errors: null,
    rate: null,
  });
  expect(summarize([{ ...sample, requests: 0, errors: 0 }])).toMatchObject({
    requests: 0,
    rate: null,
  });
  expect(summarize([{ ...sample, errors: 0 }]).rate).toBe(0);
});

it("reconciles the complete source snapshot under Option A", () => {
  const report = buildReport(data.records, data, data.services);
  expect(data.records).toHaveLength(238);
  expect(data.findings).toHaveLength(6);
  expect(report).toMatchObject({
    expected: 240,
    coverage: 238,
    total: { requests: 44133921, errors: 167073, samples: 236 },
  });
  expect(report.total.rate).toBeCloseTo(0.378559, 6);
  expect(report.daily[18].samples).toBe(6);
});

it("filters inclusively and leaves October 19 as a gap for payments", () => {
  const range = { start: "2026-10-18", end: "2026-10-20" };
  const rows = filterUsage(data.records, range, "payments-api");
  expect(rows.map((row) => row.date).sort()).toEqual([range.start, range.end]);
  expect(
    buildReport(rows, range, ["payments-api"]).daily[1].requests,
  ).toBeNull();
});

it("detects search deterioration and skips incomplete comparisons", () => {
  const result = compareWeeks(data.records, dates, data.services);
  expect(result.skipped).toEqual(["payments-api", "web-gateway"]);
  expect(result.worst).toMatchObject({
    service: "search",
    previous: { errors: 13495, latency: 264 },
    current: { errors: 42156, latency: 1102 },
  });
  expect(result.worst?.delta).toBeCloseTo(1.8546, 4);
});

it("avoids alerts for flat performance or a short window", () => {
  const flat = dates.map((date) => ({ ...sample, date }));
  expect(compareWeeks(flat, dates, ["demo"]).worst).toBeUndefined();
  expect(
    compareWeeks(data.records, dates.slice(-13), data.services).worst,
  ).toBeUndefined();
});

it("serves the processed snapshot and rejects unknown API routes", async () => {
  const server = createApp(data).listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string")
      throw new Error("No test port");
    const base = "http://127.0.0.1:" + address.port;
    const response = await fetch(base + "/api/usage");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(data);
    expect((await fetch(base + "/api/unknown")).status).toBe(404);
  } finally {
    server.close();
  }
});

it("preserves valid traffic even if optional measurements are absent or malformed", () => {
  const { records, findings } = normalizeUsage([
    {
      date: sample.date,
      service: " DEMO ",
      region: sample.region,
      requests: 10,
      errors: 1,
      cost_usd: "invalid",
    },
  ]);
  expect(records[0]).toMatchObject({
    service: "demo",
    requests: 10,
    errors: 1,
    p95_ms: null,
    cost_usd: null,
  });
  expect(findings).toHaveLength(2);
});

it("marks only the incomplete fleet day and allows an empty snapshot", () => {
  expect(
    buildReport(data.records, data, data.services)
      .daily.filter((d) => d.partial)
      .map((d) => d.date),
  ).toEqual(["2026-10-19"]);
  expect(normalizeUsage([]).records).toEqual([]);
  expect(() => normalizeUsage({})).toThrow("Expected an array");
});

it("keeps each conflicting source row traceable and leaves missing days without invented rows", () => {
  const findings = data.findings.filter((f) => f.date === "2026-10-19");
  expect(findings.find((f) => f.service === "payments-api")).toMatchObject({
    action: "Excluded 2 rows",
    rows: [
      { line: 147, raw: { service: "payments-api", requests: 95398 } },
      { line: 152, raw: { service: "Payments-API", requests: 588035 } },
    ],
  });
  expect(findings.find((f) => f.service === "web-gateway")?.rows).toEqual([]);
});

it("keeps a known service-day in the denominator when counts are invalid", () => {
  const snapshot = normalizeUsage([
    sample,
    { ...sample, date: "2026-10-02", errors: 101 },
  ]);
  const report = buildReport(snapshot.records, snapshot, snapshot.services);

  expect(report).toMatchObject({
    coverage: 1,
    expected: 2,
    total: { requests: 100, errors: 2 },
  });
  expect(report.daily[1].rate).toBeNull();
  expect(snapshot.findings[0]).toMatchObject({
    date: "2026-10-02",
    service: "demo",
    action: "Excluded row",
  });
});

it("uses the last 14 selected calendar days and skips zero-traffic weeks", () => {
  const selected = dates.slice(0, 14);
  const rows = selected.map((date, index) => ({
    ...sample,
    date,
    errors: index < 7 ? 1 : 3,
  }));
  const idle = rows.map((row) => ({
    ...row,
    service: "idle",
    requests: 0,
    errors: 0,
  }));
  const result = compareWeeks([...rows, ...idle], selected, ["demo", "idle"]);

  expect(result.skipped).toEqual(["idle"]);
  expect(result.worst).toMatchObject({
    service: "demo",
    delta: 2,
    previousRange: { start: selected[0], end: selected[6] },
    currentRange: { start: selected[7], end: selected[13] },
  });
});

it("rejects incomplete API date bounds but accepts a genuine empty snapshot", async () => {
  const empty = normalizeUsage([]);
  const request = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ records: [], services: [], findings: [] }),
    )
    .mockResolvedValueOnce(Response.json({ ...data, end: "invalid" }))
    .mockResolvedValueOnce(Response.json(empty));
  const { signal } = new AbortController();

  vi.stubGlobal("fetch", request);
  try {
    await expect(fetchUsage(signal)).rejects.toThrow(
      "Unexpected usage response",
    );
    await expect(fetchUsage(signal)).rejects.toThrow(
      "Invalid usage date range",
    );
    await expect(fetchUsage(signal)).resolves.toEqual(empty);
  } finally {
    vi.unstubAllGlobals();
  }
});
