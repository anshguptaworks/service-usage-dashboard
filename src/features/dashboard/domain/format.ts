const numberFormatter = new Intl.NumberFormat("en-US");
const shortDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
});
const fullDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  year: "numeric",
});

export const formatNumber = (value: number | null) =>
  value === null ? "—" : numberFormatter.format(value);

export const formatPercent = (value: number | null, digits = 2) =>
  value === null ? "—" : value.toFixed(digits) + "%";

export const formatDate = (date: string, includeYear = false) =>
  (includeYear ? fullDate : shortDate).format(new Date(date));
