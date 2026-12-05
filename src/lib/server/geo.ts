import "server-only";
import { VIZAG_BOUNDS } from "@/lib/constants";

/* Small TTL cache shared by geocoding and nearby-place lookups. */
const cache = new Map<string, { at: number; value: unknown }>();
function cached<T>(key: string, ttlMs: number): T | undefined {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  return undefined;
}
function store(key: string, value: unknown) {
  if (cache.size > 2000) cache.delete(cache.keys().next().value!);
  cache.set(key, { at: Date.now(), value });
}

/** Nominatim's usage policy allows at most 1 request/second — serialise calls. */
let chain: Promise<unknown> = Promise.resolve();
let last = 0;
function throttled<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(async () => {
    const wait = Math.max(0, last + 1100 - Date.now());
    if (wait) await new Promise((r) => setTimeout(r, wait));
    last = Date.now();
    return fn();
  });
  chain = run.catch(() => {});
  return run;
}

export interface GeocodeResult {
  label: string;
  lat: number;
  lng: number;
}

/** Address search restricted to the Visakhapatnam region (Nominatim-compatible API). */
export async function geocode(q: string): Promise<GeocodeResult[]> {
  const key = `geo:${q.toLowerCase()}`;
  const hit = cached<GeocodeResult[]>(key, 24 * 3600_000);
  if (hit) return hit;
  const base = (process.env.GEOCODER_BASE_URL || "https://nominatim.openstreetmap.org").replace(/\/$/, "");
  const [[south, west], [north, east]] = VIZAG_BOUNDS;
  const u = new URL(`${base}/search`);
  u.searchParams.set("q", /vizag|visakhapatnam/i.test(q) ? q : `${q}, Visakhapatnam`);
  u.searchParams.set("format", "jsonv2");
  u.searchParams.set("limit", "6");
  u.searchParams.set("countrycodes", "in");
  u.searchParams.set("viewbox", `${west},${north},${east},${south}`);
  u.searchParams.set("bounded", "1");
  if (process.env.GEOCODER_API_KEY) u.searchParams.set("key", process.env.GEOCODER_API_KEY);
  const res = await throttled(() =>
    fetch(u, {
      headers: { "User-Agent": process.env.GEOCODER_USER_AGENT || "ManaVizagProperties/1.0", "Accept-Language": "en" },
      signal: AbortSignal.timeout(8000),
    }),
  );
  if (!res.ok) throw new Error(`Geocoder responded ${res.status}`);
  const rows = (await res.json()) as { display_name: string; lat: string; lon: string }[];
  const results = rows.map((r) => ({
    label: r.display_name.replace(/, (Andhra Pradesh|India|\d{6})/g, "").slice(0, 140),
    lat: Number(r.lat),
    lng: Number(r.lon),
  }));
  store(key, results);
  return results;
}

export interface NearbyPlace {
  id: string;
  name: string;
  group: "education" | "health" | "shopping" | "transport" | "landmark";
  kind: string;
  lat: number;
  lng: number;
  distanceKm: number;
}

function haversine(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

/** Schools, hospitals, shopping, transport and landmarks from OpenStreetMap (Overpass API). */
export async function nearbyPlaces(lat: number, lng: number): Promise<NearbyPlace[]> {
  const rlat = lat.toFixed(3);
  const rlng = lng.toFixed(3);
  const key = `near:${rlat},${rlng}`;
  const hit = cached<NearbyPlace[]>(key, 7 * 24 * 3600_000);
  if (hit) return hit;
  const r = 2500;
  const around = `(around:${r},${rlat},${rlng})`;
  const query = `[out:json][timeout:20];(
    nwr["amenity"~"^(school|college|university|kindergarten)$"]["name"]${around};
    nwr["amenity"~"^(hospital|clinic)$"]["name"]${around};
    nwr["shop"~"^(mall|supermarket|department_store)$"]["name"]${around};
    nwr["railway"="station"]["name"]${around};
    nwr["amenity"="bus_station"]["name"]${around};
    nwr["highway"="bus_stop"]["name"](around:800,${rlat},${rlng});
    nwr["tourism"~"^(attraction|museum|viewpoint)$"]["name"]${around};
    nwr["leisure"="park"]["name"](around:1500,${rlat},${rlng});
  );out center 120;`;
  // Public Overpass servers are often busy — try each configured endpoint in turn.
  const endpoints = (process.env.OVERPASS_URL || "https://overpass-api.de/api/interpreter,https://overpass.kumi.systems/api/interpreter,https://maps.mail.ru/osm/tools/overpass/api/interpreter")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  let res: Response | null = null;
  let lastError: unknown = null;
  for (const endpoint of endpoints) {
    try {
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": process.env.GEOCODER_USER_AGENT || "ManaVizagProperties/1.0" },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(12000),
      });
      if (r.ok) {
        res = r;
        break;
      }
      lastError = new Error(`Overpass ${endpoint} responded ${r.status}`);
    } catch (e) {
      lastError = e;
    }
  }
  if (!res) throw lastError ?? new Error("Overpass unavailable");
  const data = (await res.json()) as {
    elements: { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }[];
  };
  const seen = new Set<string>();
  const places: NearbyPlace[] = [];
  for (const el of data.elements) {
    const tags = el.tags ?? {};
    const pLat = el.lat ?? el.center?.lat;
    const pLng = el.lon ?? el.center?.lon;
    if (pLat == null || pLng == null || !tags.name) continue;
    let group: NearbyPlace["group"];
    let kind: string;
    if (/school|college|university|kindergarten/.test(tags.amenity ?? "")) [group, kind] = ["education", tags.amenity];
    else if (/hospital|clinic/.test(tags.amenity ?? "")) [group, kind] = ["health", tags.amenity];
    else if (tags.shop) [group, kind] = ["shopping", tags.shop.replace("_", " ")];
    else if (tags.railway === "station") [group, kind] = ["transport", "railway station"];
    else if (tags.amenity === "bus_station" || tags.highway === "bus_stop") [group, kind] = ["transport", "bus stop"];
    else [group, kind] = ["landmark", tags.tourism ?? tags.leisure ?? "landmark"];
    const dedupe = `${group}:${tags.name.toLowerCase()}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    places.push({ id: `${el.type}/${el.id}`, name: tags.name, group, kind, lat: pLat, lng: pLng, distanceKm: haversine(lat, lng, pLat, pLng) });
  }
  places.sort((a, b) => a.distanceKm - b.distanceKm);
  // Keep the closest few per group
  const per: Record<string, number> = {};
  const result = places.filter((p) => (per[p.group] = (per[p.group] ?? 0) + 1) <= 5);
  store(key, result);
  return result;
}
