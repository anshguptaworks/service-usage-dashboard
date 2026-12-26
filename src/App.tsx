import { useEffect, useState } from "react";

import { Dashboard } from "./features/dashboard";
import { fetchUsage } from "./features/dashboard/api/fetchUsage";
import { formatDate } from "./features/dashboard/domain/format";
import type { Snapshot } from "../shared/usage.ts";

export const App = () => {
  const [data, setData] = useState<Snapshot>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchUsage(controller.signal)
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [attempt]);

  return (
    <>
      <header>
        <div className="row">
          <div className="title">Service Usage Dashboard</div>
          {data?.end && (
            <div className="snapshot">
              Available data · {formatDate(data.start)} –{" "}
              {formatDate(data.end, true)}
            </div>
          )}
        </div>
      </header>
      {data ? (
        <Dashboard data={data} />
      ) : (
        <main className="empty">
          {failed ? (
            <div role="alert">
              <p>Couldn’t load usage data.</p>
              <button
                onClick={() => {
                  setFailed(false);
                  setAttempt((a) => a + 1);
                }}
              >
                Retry
              </button>
            </div>
          ) : (
            <p role="status">Loading usage data…</p>
          )}
        </main>
      )}
    </>
  );
};
