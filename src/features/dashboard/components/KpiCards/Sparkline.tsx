import { LineChart, Line, ResponsiveContainer, YAxis } from "recharts";

import type { Report, Metric } from "../../domain/metrics";

interface SparklineProps {
  daily: Report["daily"];
  metric: Metric;
}

export const Sparkline = ({ daily, metric }: SparklineProps) => (
  <aside aria-hidden="true">
    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
      <LineChart
        data={daily}
        accessibilityLayer={false}
        margin={{ top: 3, right: 2, left: 2, bottom: 0 }}
      >
        <YAxis hide domain={["dataMin", "dataMax"]} />
        <Line
          dot={false}
          dataKey={metric}
          stroke="#456b99"
          strokeWidth={1.7}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  </aside>
);
