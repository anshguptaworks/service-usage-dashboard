import { useRef, useState } from "react";
import { ChevronRight, Search } from "lucide-react";

import {
  METRIC_LABELS,
  type Report,
  type ServiceSummary,
} from "../../domain/metrics";
import { formatNumber, formatPercent } from "../../domain/format";
import { SortableHeader, type SortOrder } from "./SortableHeader";
import styles from "./ServiceTable.module.css";

const COLUMNS = {
  requests: METRIC_LABELS.requests,
  errors: METRIC_LABELS.errors,
  rate: METRIC_LABELS.rate,
  latency: "Median daily P95",
} as const;

interface ServiceTableProps {
  report: Report;
  onSelect: (service: string) => void;
}

const compareServices = (
  left: ServiceSummary,
  right: ServiceSummary,
  sort: SortOrder,
) => {
  const a = left[sort.key];
  const b = right[sort.key];

  // Unavailable measurements stay last in either sort direction.
  if (a === null || b === null) return Number(a === null) - Number(b === null);

  return sort.direction === "descending" ? b - a : a - b;
};

export const ServiceTable = ({ report, onSelect }: ServiceTableProps) => {
  const panel = useRef<HTMLElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOrder>({
    key: "rate",
    direction: "descending",
  });

  const query = search.trim().toLowerCase();
  const rows = report.table
    .filter((row) => row.service.includes(query))
    .sort((a, b) => compareServices(a, b, sort));

  const updateSearch = (value: string) => {
    const element = panel.current;

    // Reserve only the space needed to prevent a scroll jump near the page bottom.
    if (element && !search && value) {
      const remaining =
        document.documentElement.scrollHeight -
        window.scrollY -
        window.innerHeight;
      element.style.minHeight =
        Math.max(0, element.offsetHeight - remaining) + "px";
    }

    if (element && !value) element.style.minHeight = "";
    setSearch(value);
  };

  const clearSearch = () => {
    updateSearch("");
    searchInput.current?.focus();
  };

  return (
    <section ref={panel} className={"panel " + styles.table}>
      <div className="row">
        <h2>Service performance</h2>
        <label>
          <Search />
          <input
            ref={searchInput}
            type="search"
            aria-label="Search services"
            placeholder="Search services"
            value={search}
            onChange={(event) => updateSearch(event.target.value)}
          />
        </label>
      </div>

      <table aria-label="Service performance">
        <thead>
          <tr>
            <th>Service</th>
            {(Object.keys(COLUMNS) as Array<keyof typeof COLUMNS>).map(
              (metric) => (
                <SortableHeader
                  key={metric}
                  metric={metric}
                  title={COLUMNS[metric]}
                  sort={sort}
                  onSort={setSort}
                />
              ),
            )}
            <th>Days</th>
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => (
            <tr key={row.service}>
              <td>
                <button onClick={() => onSelect(row.service)}>
                  {row.service}
                  <ChevronRight />
                </button>
                <small>{row.region}</small>
              </td>
              <td data-label={COLUMNS.requests}>
                {formatNumber(row.requests)}
              </td>
              <td data-label={COLUMNS.errors}>{formatNumber(row.errors)}</td>
              <td data-label={COLUMNS.rate}>
                <b>{formatPercent(row.rate, 3)}</b>
              </td>
              <td data-label={COLUMNS.latency}>
                {row.latency === null ? "—" : formatNumber(row.latency) + " ms"}
                {row.samples < row.days && (
                  <small>
                    {row.samples} of {row.days} days
                  </small>
                )}
              </td>
              <td data-label="Days">
                {row.days}/{report.daily.length}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {!rows.length && (
        <div className="empty" role="status">
          No matching services.{" "}
          <button onClick={clearSearch}>Clear search</button>
        </div>
      )}
    </section>
  );
};
