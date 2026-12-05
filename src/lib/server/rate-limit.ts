import "server-only";
import { HttpError } from "./api";

/**
 * Small in-memory fixed-window limiter. Good enough for a single instance;
 * use Redis/Upstash (same interface) when running several instances.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now();
  if (buckets.size > 10_000) {
    for (const [k, b] of buckets) if (b.resetAt < now) buckets.delete(k);
  }
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  b.count += 1;
  if (b.count > limit) {
    const wait = Math.ceil((b.resetAt - now) / 1000);
    throw new HttpError(429, `Too many requests. Please try again in ${wait} seconds.`);
  }
}
