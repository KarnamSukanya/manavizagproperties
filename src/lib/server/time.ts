import "server-only";

/** Current date in India (YYYY-MM-DD). */
export function istToday(): string {
  return new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Minutes since midnight, India time. */
export function istMinutesNow(): number {
  const d = new Date(Date.now() + 5.5 * 3600_000);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

export function slotStartMinutes(slot: string): number {
  const [h, m] = slot.split("-")[0].split(":").map(Number);
  return h * 60 + m;
}
