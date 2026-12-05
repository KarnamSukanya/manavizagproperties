import { clientIp, handler, HttpError, json } from "@/lib/server/api";
import { geocode } from "@/lib/server/geo";
import { rateLimit } from "@/lib/server/rate-limit";

export const GET = handler(async (req: Request) => {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 3) return json({ results: [] });
  rateLimit(`geocode:${clientIp(req)}`, 30, 60_000);
  try {
    return json({ results: await geocode(q.slice(0, 120)) });
  } catch (e) {
    console.error("[geocode]", e);
    throw new HttpError(503, "Address search is temporarily unavailable. Try a locality name instead.");
  }
});
