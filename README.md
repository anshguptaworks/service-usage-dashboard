# Service Usage Dashboard

A morning view for an operations lead reviewing 30 days of traffic across eight services. Start with the largest week-over-week increase in error rate, then inspect the service’s daily traffic, errors and latency.

## Run locally

Use Node.js 24 and npm. Install the locked dependencies once with `npm ci`. From the project root, start the API and UI together with one command.

```sh
npm run dev
```

Open [the dashboard](http://127.0.0.1:4173) or [GET /api/usage](http://127.0.0.1:4173/api/usage). No credentials or database are required. Development uses loopback and the port defaults to 4173.

For a production preview, stop the development server, run `npm run build`, then `npm start`. Express serves the built UI and API on the same port. Production accepts an explicit `HOST` and `PORT`, for example `HOST=127.0.0.1 PORT=4175 npm start` in a POSIX shell. The API includes source observations and has no authentication. Keep it local for this exercise.

## What needs attention?

**Investigate `search` first.** Errors more than tripled while request volume fell slightly. On October 30, search accounted for 9,911 of 12,884 observed errors (76.9%). The snapshot cannot establish the cause.

| Search metric | Oct 17–23 | Oct 24–30 |
| --- | ---: | ---: |
| Requests | 1,605,568 | 1,564,182 |
| Errors | 13,495 | 42,156 |
| Error rate | 0.84% | 2.70% |
| Median daily P95 latency | 264 ms | 1,102 ms |

Choose **Inspect search** to focus the dashboard. The service selector and inclusive date range update the metrics, chart, weekly comparison and table. Use the arrow keys and Enter to select a service or Escape to cancel. Table search filters only the rows. Select a numeric heading to sort. **Data quality** always describes the full snapshot.

## Metrics

| KPI | Calculation | Oct 1–30, 2026 |
| --- | --- | ---: |
| Total requests | Sum of accepted requests | 44,133,921 |
| Total errors | Sum of accepted errors | 167,073 |
| Error rate | 100 × total errors ÷ total requests | 0.379% |

The rate weights each request equally. Zero traffic gives an unavailable rate. An empty selection shows no totals. A measured zero remains visible.

The comparison uses the last seven calendar days of the selection and the seven immediately before them. Each service needs seven observed days and positive total traffic in each week. The largest positive difference in weighted error rates wins. Search increased by **1.85 percentage points** using unrounded rates. Short windows, skipped services and weeks without increases are identified in the UI. There are no service targets in the file, so this ranking cannot establish an SLA breach.

The daily P95 chart is available for a single service. The table reports the median of available daily P95 values in milliseconds. Daily percentiles cannot reconstruct a combined request-level P95.

## Data quality and exclusions

The [original JSON](data/service-usage.json) contains 241 rows with ISO dates, service and region identifiers, request and error counts, P95 latency in milliseconds and cost in USD. The file covers October 1–30, 2026. Nine raw names normalize to eight services across four regions. Each service appears in one region.

**238 of 240 expected service-days contribute to totals.** Of those, 236 have latency. Only six services contribute on October 19. Totals including that day are partial. Expand individual source rows in the quality table to inspect the original values. Row numbers count JSON array entries from 1.

| Date | Service | Issue and treatment |
| --- | --- | --- |
| Oct 5 | media-resize | Row 38 has null latency. Keep counts and cost. |
| Oct 9 | search | Retain and flag the −$130.28 cost in row 67. It could be a credit or a data error. |
| Oct 12 | payments-api | Remove the identical extra copy at row 91. |
| Oct 15 | auth-api | Row 114 has null latency. Keep counts and cost. |
| Oct 19 | payments-api | Exclude both conflicting records, rows 147 and 152. |
| Oct 19 | web-gateway | Leave the missing observation as a gap. |

After exact deduplication, the API groups by date, trimmed lowercase service name and region. The two payment rows in `ap-south-1` disagree. Row 147 reports 95,398 requests for `payments-api`. Row 152 reports 588,035 for `Payments-API`. The second resembles gateway traffic, but the file provides no proof. Excluding both may omit legitimate payments traffic. It avoids choosing an arbitrary winner or silently moving traffic to another service.

Invalid identifiers, dates or counts exclude a row and produce a finding. Counts must be nonnegative integers with errors no greater than requests. If the identity is valid, rejected counts still leave an expected service-day. Invalid optional measurements affect only their own fields.

## Code map

| Path | Responsibility |
| --- | --- |
| [server](server) | Node runs TypeScript directly. Express serves one snapshot, validated with Zod at startup. Restart after changing the file. |
| [shared/usage.ts](shared/usage.ts) | API contracts and UTC date enumeration |
| [src/App.tsx](src/App.tsx) | React loading, failure and retry states |
| [Dashboard.tsx](src/features/dashboard/Dashboard.tsx) | Filter state and view composition |
| [domain](src/features/dashboard/domain) | Pure calculations, calendar comparisons and formatting |
| [components](src/features/dashboard/components) | Filters, Recharts visualizations, service table and quality report with CSS Modules |
| [tests/usage.test.ts](tests/usage.test.ts) | Validation fixtures, snapshot regression and HTTP integration |

The API returns accepted records, normalized services, inclusive date bounds and findings with source rows. React fetches this small snapshot once per load, with explicit retry on failure. Filtering runs locally.

## Verification

Checked with Node.js 24.16.0 and npm 11.13.0.

- A clean copy installed from the locked dependency tree using `npm ci --offline --no-audit` with a populated cache.
- `npm test` passed all 16 tests. `npm run typecheck`, `npm run lint`, Prettier checks and `npm run build` passed.
- Separate Playwright runs in Chrome verified `npm run dev` and the production server on port 4175. Checks covered all services, headline totals, date limits, keyboard interaction, search, sorting, stable column widths, source disclosures, missing values, an empty snapshot and recovery from both invalid API date bounds and a simulated HTTP 503.
- Checked layouts from 320 to 1440 pixels. Axe-core found no violations in the tested overview, menu, date dialog, service detail and quality views. This is limited to those browser states. The browser checks are separate from `npm test`.

## What I would improve

Add stable source identifiers and a history of corrections. That would let an operator resolve the October 19 conflict and explain later changes to totals. The current coverage and latency summaries assume the supplied one-region-per-service model.
