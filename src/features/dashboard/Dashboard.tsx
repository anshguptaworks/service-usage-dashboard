import { useState } from "react";

import type { Snapshot } from "../../../shared/usage.ts";
import { ServiceFilter } from "./components/ServiceFilter";
import { ServiceTable } from "./components/ServiceTable";
import { ServiceInsight } from "./components/ServiceInsight";
import { KpiCards } from "./components/KpiCards";
import { TrendChart } from "./components/TrendChart";
import { DataQuality } from "./components/DataQuality";
import { filterUsage, buildReport } from "./domain/metrics";
import { compareWeeks } from "./domain/insight";

interface DashboardProps {
  data: Snapshot;
}

export const Dashboard = ({ data }: DashboardProps) => {
  const bounds = { start: data.start, end: data.end };
  const [range, setRange] = useState(bounds);
  const [service, setService] = useState("");

  const services = service ? [service] : data.services;
  const rows = filterUsage(data.records, range, service);
  const report = buildReport(rows, range, services);
  const dates = report.daily.map((row) => row.date);
  const partial = report.coverage < report.expected;

  const inspectService = (name: string) => {
    setService(name);
    window.scrollTo(0, 0);
  };

  return (
    <main>
      <section className="row heading">
        <div>
          <h1>Usage overview</h1>
          <p className={partial ? "partial" : ""} role="status">
            {partial ? "Partial coverage · " : ""}
            {report.coverage} of {report.expected} service-days available
            {partial && " · Missing days excluded"}
          </p>
        </div>
        {data.start && (
          <ServiceFilter
            services={data.services}
            service={service}
            bounds={bounds}
            range={range}
            onService={setService}
            onRange={setRange}
          />
        )}
      </section>

      {rows.length ? (
        <>
          <KpiCards report={report} />
          <ServiceInsight
            comparison={compareWeeks(rows, dates, services)}
            dayCount={dates.length}
            serviceCount={services.length}
            onSelect={inspectService}
          />
          <TrendChart daily={report.daily} service={service} />
          <ServiceTable
            key={service}
            report={report}
            onSelect={inspectService}
          />
        </>
      ) : (
        <div className="panel empty">
          No usage records available for this selection.
        </div>
      )}

      <DataQuality data={data} />
    </main>
  );
};
