function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Local calendar day (YYYY-MM-DD) of an ISO timestamp. */
export function localDay(timestamp: string): string {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local hour of day (0-23) of an ISO timestamp. */
export function localHour(timestamp: string): number {
  return new Date(timestamp).getHours();
}
