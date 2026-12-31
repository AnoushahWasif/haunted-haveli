export const NIGHT_SECONDS = 24 * 60 * 60;

/** Seconds since midnight as "02:14". The recordings are in UTC, one file per UTC day. */
export function clockTime(seconds: number): string {
  const s = Math.min(Math.max(Math.floor(seconds), 0), NIGHT_SECONDS - 1);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(Math.floor(s / 3600))}:${two(Math.floor((s % 3600) / 60))}`;
}

/** How long a visit lasted, in words. */
export function lasted(seconds: number): string {
  if (seconds < 1) return "less than a second";
  const s = Math.round(seconds);
  if (s < 60) return `${s} second${s === 1 ? "" : "s"}`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} minute${m === 1 ? "" : "s"}`;
  const h = Math.round(m / 60);
  return `${h} hour${h === 1 ? "" : "s"}`;
}
