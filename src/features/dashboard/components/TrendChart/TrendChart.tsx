import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { METRIC_LABELS, type Report, type Metric } from "../../domain/metrics";
import { formatDate, formatNumber, formatPercent } from "../../domain/format";
import styles from "./TrendChart.module.css";

const compactNumber = new Intl.NumberFormat("en-US", { notation: "compact" });

interface TrendChartProps {
  daily: Report["daily"];
  service: string;
}

export const TrendChart = ({ daily, service }: TrendChartProps) => {
  const [metric, setMetric] = useState<Metric>("rate");
  const key = metric === "latency" && !service ? "rate" : metric;
  const count = daily.filter((d) => d[key] !== null).length;
  const unit = key === "latency" ? " ms" : "";

  return (
    <section className={"panel " + styles.chart}>
      <div className="row">
        <h2>{METRIC_LABELS[key]} over time</h2>
        <div className={styles.tabs}>
          {(Object.keys(METRIC_LABELS) as Metric[])
            .filter((k) => service || k !== "latency")
            .map((k) => (
              <button
                key={k}
                aria-pressed={k === key}
                onClick={() => setMetric(k)}
              >
                {METRIC_LABELS[k]}
              </button>
            ))}
        </div>
      </div>
      {count === 0 ? (
        <p className="empty">No measurements available for this selection.</p>
      ) : (
        <div className={styles.plot}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart
              data={daily}
              margin={{ right: 24, left: 0, top: 9, bottom: 0 }}
              aria-label={METRIC_LABELS[key] + " by date"}
            >
              <CartesianGrid
                vertical={false}
                stroke="#dfe5ed"
                strokeDasharray="4 4"
              />
              <XAxis
                dataKey="date"
                tickFormatter={(d) => formatDate(d)}
                minTickGap={28}
                tickMargin={10}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tickFormatter={(v) =>
                  key === "rate"
                    ? Number(v.toFixed(3)) + "%"
                    : compactNumber.format(v) + unit
                }
                tickLine={false}
                axisLine={false}
                width={60}
                tickMargin={10}
              />
              <Tooltip
                labelFormatter={(d) =>
                  formatDate(String(d), true) +
                  (daily.find((row) => row.date === d)?.partial
                    ? " · Partial coverage"
                    : "")
                }
                filterNull={false}
                formatter={(value) =>
                  value == null
                    ? "Unavailable"
                    : key === "rate"
                      ? formatPercent(Number(value), 3)
                      : formatNumber(Number(value)) + unit
                }
                contentStyle={{ borderRadius: 9 }}
              />
              <Area
                dataKey={key}
                name={METRIC_LABELS[key]}
                stroke="#225fb5"
                strokeWidth={2.2}
                fill="#f1f6fc"
                isAnimationActive={false}
                dot={count < daily.length || count === 1 ? { r: 3 } : false}
                activeDot={{ r: 5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
};
