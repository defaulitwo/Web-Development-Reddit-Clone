const UNITS = [
  ["year", 31536000],
  ["month", 2592000],
  ["week", 604800],
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
];

const SHORT = { year: "y", month: "mo", week: "w", day: "d", hour: "h", minute: "m" };

function secondsSince(input) {
  if (!input) return null;
  const time = new Date(input).getTime();
  if (Number.isNaN(time)) return null;
  return Math.max(0, (Date.now() - time) / 1000);
}

// "10 hours ago" (posts)
export function timeAgo(input) {
  const seconds = secondsSince(input);
  if (seconds === null) return "";
  if (seconds < 45) return "just now";
  for (const [unit, size] of UNITS) {
    const value = Math.floor(seconds / size);
    if (value >= 1) return `${value} ${unit}${value > 1 ? "s" : ""} ago`;
  }
  return "just now";
}

// "10h ago" (comments)
export function shortTimeAgo(input) {
  const seconds = secondsSince(input);
  if (seconds === null) return "";
  if (seconds < 45) return "now";
  for (const [unit, size] of UNITS) {
    const value = Math.floor(seconds / size);
    if (value >= 1) return `${value}${SHORT[unit]} ago`;
  }
  return "now";
}

export function formatDate(input) {
  if (!input) return "";
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function trimDecimal(value) {
  return value.toFixed(1).replace(/\.0$/, "");
}

// 999 -> "999", 1000 -> "1k", 1530 -> "1.5k", 2_400_000 -> "2.4m"
export function compactNumber(input) {
  const value = Number(input) || 0;
  const abs = Math.abs(value);
  if (abs < 1000) return String(value);
  if (abs < 1_000_000) return `${trimDecimal(value / 1000)}k`;
  return `${trimDecimal(value / 1_000_000)}m`;
}

export function pluralize(count, word) {
  return `${compactNumber(count)} ${word}${Number(count) === 1 ? "" : "s"}`;
}