import { CalendarDays, ChevronDown } from "lucide-react";
import { useRef, useState } from "react";

import { datesBetween, type DateRange } from "../../../../../shared/usage.ts";
import { formatDate } from "../../domain/format";
import { DAYS_PER_WEEK } from "../../domain/insight";
import styles from "./ServiceFilter.module.css";

interface DateRangeFilterProps {
  bounds: DateRange;
  range: DateRange;
  onRange: (range: DateRange) => void;
}

export const DateRangeFilter = ({
  bounds,
  range,
  onRange,
}: DateRangeFilterProps) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(range);

  const selectLastWeek = () => {
    const start =
      datesBetween(bounds.start, bounds.end).at(-DAYS_PER_WEEK) ?? bounds.start;
    setDraft({ start, end: bounds.end });
  };

  return (
    <>
      <button
        className={styles.dateTrigger}
        onClick={() => {
          setDraft(range);
          dialog.current?.showModal();
        }}
      >
        <CalendarDays />
        {formatDate(range.start)} – {formatDate(range.end, true)}
        <ChevronDown />
      </button>
      <dialog ref={dialog} aria-label="Date range">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onRange(draft);
            dialog.current?.close();
          }}
        >
          <h2>Date range</h2>
          <p>
            Available dates · {formatDate(bounds.start)} –{" "}
            {formatDate(bounds.end, true)}
          </p>
          <div className="row">
            <button type="button" onClick={() => setDraft(bounds)}>
              Full period
            </button>
            <button type="button" onClick={selectLastWeek}>
              Last {DAYS_PER_WEEK} days
            </button>
          </div>
          {(["start", "end"] as const).map((key) => (
            <label key={key}>
              {key === "start" ? "From" : "Through"}
              <input
                type="date"
                required
                min={bounds.start}
                max={bounds.end}
                value={draft[key]}
                onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
              />
            </label>
          ))}
          {draft.end && draft.start > draft.end && (
            <p role="alert">Choose an end date on or after the start.</p>
          )}
          <div className="row">
            <button type="button" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button
              className="primary"
              disabled={
                !draft.start ||
                !draft.end ||
                draft.start < bounds.start ||
                draft.end > bounds.end ||
                draft.start > draft.end
              }
            >
              Apply dates
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
};
