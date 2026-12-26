import { formatNumber, formatPercent } from "../../domain/format";
import { METRIC_LABELS, type Report } from "../../domain/metrics";
import { Sparkline } from "./Sparkline";
import styles from "./KpiCards.module.css";

const CARDS = [
  { label: "Total requests", key: "requests" },
  { label: "Total errors", key: "errors" },
  { label: METRIC_LABELS.rate, key: "rate" },
] as const;

interface KpiCardsProps {
  report: Report;
}

export const KpiCards = ({ report: { daily, total } }: KpiCardsProps) => (
  <section aria-label="Key metrics" className={"panel " + styles.cards}>
    {CARDS.map(({ label, key }) => (
      <article key={key}>
        <div>{label}</div>
        <strong>
          {key === "rate"
            ? formatPercent(total.rate, 3)
            : formatNumber(total[key])}
        </strong>
        {daily.length > 1 && <Sparkline daily={daily} metric={key} />}
      </article>
    ))}
  </section>
);
