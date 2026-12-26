import type { Snapshot } from "../../../../shared/usage.ts";

export const fetchUsage = async (signal: AbortSignal): Promise<Snapshot> => {
  const response = await fetch("/api/usage", { signal });
  if (!response.ok) throw new Error("Usage request failed");

  const snapshot: Partial<Snapshot> | null = await response.json();

  if (
    !snapshot ||
    typeof snapshot.start !== "string" ||
    typeof snapshot.end !== "string" ||
    !Array.isArray(snapshot.records) ||
    !Array.isArray(snapshot.services) ||
    !Array.isArray(snapshot.findings)
  ) {
    throw new Error("Unexpected usage response");
  }

  const { start, end, records, services, findings } = snapshot;
  const emptyRange = !start && !end && !records.length && !services.length;

  if (
    !emptyRange &&
    (!Number.isFinite(Date.parse(start)) ||
      !Number.isFinite(Date.parse(end)) ||
      start > end)
  ) {
    throw new Error("Invalid usage date range");
  }

  return { start, end, records, services, findings };
};
