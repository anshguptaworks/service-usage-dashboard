import { ArrowRight, TriangleAlert } from "lucide-react";

import { COMPARISON_DAYS, type compareWeeks } from "../../domain/insight";
import { formatDate, formatNumber, formatPercent } from "../../domain/format";
import styles from "./ServiceInsight.module.css";

interface ServiceInsightProps {
  comparison: ReturnType<typeof compareWeeks>;
  dayCount: number;
  serviceCount: number;
  onSelect: (name: string) => void;
}

export const ServiceInsight = ({
  comparison: { worst, skipped },
  dayCount,
  serviceCount,
  onSelect,
}: ServiceInsightProps) => {
  if (dayCount < COMPARISON_DAYS)
    return (
      <p>
        Choose at least {COMPARISON_DAYS} days for a week-over-week comparison.
      </p>
    );

  const note = skipped.length
    ? ` Comparison excludes ${new Intl.ListFormat("en").format(skipped)} (missing days or zero requests).`
    : "";

  if (!worst) {
    return (
      <p>
        {skipped.length < serviceCount &&
          "No increase in error rate among comparable services."}
        {note}
      </p>
    );
  }

  const { service, previous, current, delta, previousRange, currentRange } =
    worst;
  const digits = delta < 0.01 ? 4 : 2;
  const change = delta < 0.0001 ? "<0.0001" : "+" + delta.toFixed(digits);

  return (
    <section className={styles.alert}>
      <TriangleAlert />
      <div>
        <h2>
          {service.charAt(0).toUpperCase() + service.slice(1)} error rate rose
          from {formatPercent(previous.rate, digits)} to{" "}
          {formatPercent(current.rate, digits)} <span>{change} pp</span>
        </h2>
        <p>
          {formatNumber(current.errors)} errors (
          {formatDate(currentRange.start)}–{formatDate(currentRange.end)}) vs.{" "}
          {formatNumber(previous.errors)} ({formatDate(previousRange.start)}–
          {formatDate(previousRange.end)}).{" "}
          {current.samples > 0 && previous.samples > 0 && (
            <>
              Median daily P95 {formatNumber(previous.latency)} →{" "}
              {formatNumber(current.latency)} ms.
            </>
          )}
          {note}
        </p>
      </div>
      {serviceCount > 1 && (
        <button onClick={() => onSelect(service)}>
          Inspect {service}
          <ArrowRight />
        </button>
      )}
    </section>
  );
};
