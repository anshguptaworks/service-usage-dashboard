import { RotateCcw } from "lucide-react";

import type { DateRange } from "../../../../../shared/usage.ts";
import { ServiceSelect } from "../ServiceSelect";
import { DateRangeFilter } from "./DateRangeFilter";
import styles from "./ServiceFilter.module.css";

interface ServiceFilterProps {
  services: string[];
  service: string;
  range: DateRange;
  bounds: DateRange;
  onService: (name: string) => void;
  onRange: (range: DateRange) => void;
}

export const ServiceFilter = ({
  services,
  service,
  range,
  bounds,
  onService,
  onRange,
}: ServiceFilterProps) => {
  const reset = () => {
    onService("");
    onRange(bounds);
  };

  const changed =
    service || range.start !== bounds.start || range.end !== bounds.end;

  return (
    <div className={styles.filters}>
      {changed && (
        <button
          title="Reset filters"
          aria-label="Reset filters"
          onClick={reset}
        >
          <RotateCcw />
        </button>
      )}
      <ServiceSelect
        services={services}
        service={service}
        onChange={onService}
      />
      <DateRangeFilter bounds={bounds} range={range} onRange={onRange} />
    </div>
  );
};
