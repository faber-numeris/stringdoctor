// Pure relative-time and UTC/local date formatters shared by timestamp, JWT and UUID detectors.
// Example: formatRelativeTime(now + 120_000, now) -> 'in 2 minutes'.
const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const SECONDS_PER_DAY = 86_400;
const DAYS_PER_YEAR = 365;
const JUST_NOW_SECONDS = 5;

const UNITS: readonly (readonly [number, string])[] = [
  [DAYS_PER_YEAR * SECONDS_PER_DAY, 'year'],
  [SECONDS_PER_DAY, 'day'],
  [SECONDS_PER_HOUR, 'hour'],
  [SECONDS_PER_MINUTE, 'minute'],
  [1, 'second'],
];

export function formatRelativeTime(targetMs: number, nowMs: number): string {
  const diffSeconds = Math.round((targetMs - nowMs) / MS_PER_SECOND);
  const absSeconds = Math.abs(diffSeconds);
  if (absSeconds < JUST_NOW_SECONDS) {return 'just now';}
  for (const [unitSeconds, unitName] of UNITS) {
    if (absSeconds >= unitSeconds) {
      const count = Math.round(absSeconds / unitSeconds);
      const plural = count === 1 ? unitName : `${unitName}s`;
      return diffSeconds < 0 ? `${String(count)} ${plural} ago` : `in ${String(count)} ${plural}`;
    }
  }
  return 'just now';
}

export function formatTimestampDetails(targetMs: number, nowMs: number): readonly string[] {
  const date = new Date(targetMs);
  return [
    `UTC: ${date.toISOString()}`,
    `Local: ${date.toLocaleString()}`,
    `Relative: ${formatRelativeTime(targetMs, nowMs)}`,
  ];
}
