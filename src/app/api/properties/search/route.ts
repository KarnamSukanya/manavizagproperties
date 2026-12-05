import { searchMarkers, searchProperties } from "@/lib/data/properties";
import { handler, json } from "@/lib/server/api";
import { parseSearchParams } from "@/lib/search/params";

/** Public search API — the same engine and filters as the search pages. */
export const GET = handler(async (req: Request) => {
  const params = new URL(req.url).searchParams;
  const filters = parseSearchParams(params);
  const pageSize = Math.min(48, Math.max(1, Number(params.get("pageSize")) || 12));
  if (params.get("countOnly") === "1") {
    const { total } = await searchProperties({ ...filters, page: 1 }, 1);
    return json({ total });
  }
  const [result, markers] = await Promise.all([
    searchProperties(filters, pageSize),
    params.get("markers") === "1" ? searchMarkers(filters) : Promise.resolve(undefined),
  ]);
  return json({ ...result, markers });
});
