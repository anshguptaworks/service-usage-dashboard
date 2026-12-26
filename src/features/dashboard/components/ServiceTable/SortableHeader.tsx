import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";

import type { Metric } from "../../domain/metrics";

export interface SortOrder {
  key: Metric;
  direction: "ascending" | "descending";
}

interface SortableHeaderProps {
  metric: Metric;
  title: string;
  sort: SortOrder;
  onSort: (order: SortOrder) => void;
}

const SORT_ICONS = {
  ascending: ArrowUp,
  descending: ArrowDown,
  none: ChevronsUpDown,
} as const;

export const SortableHeader = ({
  metric,
  title,
  sort,
  onSort,
}: SortableHeaderProps) => {
  const direction = sort.key === metric ? sort.direction : "none";
  const Icon = SORT_ICONS[direction];
  const nextDirection = direction === "descending" ? "ascending" : "descending";

  return (
    <th aria-sort={direction}>
      <button onClick={() => onSort({ key: metric, direction: nextDirection })}>
        {title}
        <Icon />
      </button>
    </th>
  );
};
