import { datesBetween, type Snapshot } from "../../../../../shared/usage.ts";
import { formatDate } from "../../domain/format";
import styles from "./DataQuality.module.css";

interface DataQualityProps {
  data: Snapshot;
}

export const DataQuality = ({ data }: DataQualityProps) => {
  const observed = new Set(data.records.map((row) => row.date + row.service))
    .size;
  const expected =
    datesBetween(data.start, data.end).length * data.services.length;
  const findings = data.findings.toSorted((a, b) =>
    (a.date ?? "").localeCompare(b.date ?? ""),
  );

  return (
    <details className={"panel " + styles.quality}>
      <summary>
        Data quality · Full snapshot ({findings.length} findings)
      </summary>
      <p>
        {observed} of {expected} service-days available. Source rows are
        numbered from 1.
      </p>
      {findings.length > 0 && (
        <table aria-label="Full snapshot findings">
          <thead>
            <tr>
              <th>Date</th>
              <th>Service</th>
              <th>Issue</th>
              <th>Action taken</th>
            </tr>
          </thead>
          <tbody>
            {findings.map((item, index) => (
              <tr key={index}>
                <td data-label="Date">
                  {item.date ? formatDate(item.date) : "—"}
                </td>
                <td data-label="Service">{item.service ?? "—"}</td>
                <td data-label="Issue">{item.message}</td>
                <td data-label="Action taken">
                  <div>
                    {item.action}
                    {item.rows.map((row) => (
                      <details key={row.line}>
                        <summary>Source row {row.line}</summary>
                        <pre>
                          <code>{JSON.stringify(row.raw, null, 2)}</code>
                        </pre>
                      </details>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </details>
  );
};
