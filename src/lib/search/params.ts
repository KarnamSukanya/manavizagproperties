// Search filters <-> URL query string. Client-safe: used by the server query and the UI.
import {
  FACING_LABEL,
  FURNISHING_LABEL,
  LISTED_BY_LABEL,
  POSSESSION_LABEL,
  PURPOSE_LABEL,
  SALE_TYPE_LABEL,
  SORT_OPTIONS,
  USAGE_LABEL,
  type Purpose,
  type SortValue,
} from "../constants";
import { formatArea, formatPrice } from "../format";

export type FurnishingValue = keyof typeof FURNISHING_LABEL;
export type FacingValue = keyof typeof FACING_LABEL;
export type CategoryGroup = "residential" | "commercial" | "land" | "other";
export type ViewMode = "split" | "list" | "map";

export interface SearchFilters {
  purpose?: Purpose;
  sale?: "new" | "resale";
  type: string[];
  group?: CategoryGroup;
  loc: string[];
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  bhk: number[];
  beds?: number;
  baths?: number;
  minArea?: number;
  maxArea?: number;
  furnishing: FurnishingValue[];
  possession?: keyof typeof POSSESSION_LABEL;
  maxAge?: number;
  minFloor?: number;
  maxFloor?: number;
  maxTotalFloors?: number;
  parking?: boolean;
  facing: FacingValue[];
  gated?: boolean;
  amenities: string[];
  listedBy?: keyof typeof LISTED_BY_LABEL;
  verified?: boolean;
  // rent
  maxDeposit?: number;
  maxMaintenance?: number;
  availableBy?: string;
  // lease
  minLease?: number;
  maxLease?: number;
  maxAdvance?: number;
  usage?: keyof typeof USAGE_LABEL;
  // geo
  lat?: number;
  lng?: number;
  radius?: number;
  place?: string;
  bbox?: [number, number, number, number]; // west, south, east, north
  // presentation
  sort: SortValue;
  page: number;
  view?: ViewMode;
}

export const EMPTY_FILTERS: SearchFilters = {
  type: [],
  loc: [],
  bhk: [],
  furnishing: [],
  facing: [],
  amenities: [],
  sort: "recent",
  page: 1,
};

type RawParams = URLSearchParams | Record<string, string | string[] | undefined>;

function getter(raw: RawParams) {
  return (key: string): string | undefined => {
    if (raw instanceof URLSearchParams) return raw.get(key) ?? undefined;
    const v = raw[key];
    return Array.isArray(v) ? v[0] : v;
  };
}

const num = (v: string | undefined, min = 0, max = Number.MAX_SAFE_INTEGER): number | undefined => {
  if (v == null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
};
const list = (v: string | undefined, max = 20): string[] =>
  v
    ? v
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter((s) => /^[a-z0-9_-]{1,80}$/.test(s))
        .slice(0, max)
    : [];
const oneOf = <T extends string>(v: string | undefined, allowed: readonly T[]): T | undefined =>
  v && (allowed as readonly string[]).includes(v) ? (v as T) : undefined;
const flag = (v: string | undefined) => (v === "1" || v === "true" ? true : undefined);

export function parseSearchParams(raw: RawParams): SearchFilters {
  const g = getter(raw);
  const bboxParts = g("bbox")?.split(",").map(Number);
  const bbox =
    bboxParts && bboxParts.length === 4 && bboxParts.every(Number.isFinite)
      ? (bboxParts as [number, number, number, number])
      : undefined;
  const lat = num(g("lat"), -90, 90);
  const lng = num(g("lng"), -180, 180);
  const purpose = oneOf(g("purpose"), ["sale", "rent", "lease"] as const);
  return {
    purpose,
    sale: purpose === "sale" || !purpose ? oneOf(g("sale"), ["new", "resale"] as const) : undefined,
    type: list(g("type")),
    group: oneOf(g("group"), ["residential", "commercial", "land", "other"] as const),
    loc: list(g("loc"), 10),
    q: g("q")?.trim().slice(0, 100) || undefined,
    minPrice: num(g("minPrice")),
    maxPrice: num(g("maxPrice")),
    bhk: list(g("bhk"))
      .map(Number)
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 5),
    beds: num(g("beds"), 1, 20),
    baths: num(g("baths"), 1, 20),
    minArea: num(g("minArea")),
    maxArea: num(g("maxArea")),
    furnishing: list(g("furnishing")).filter((f): f is FurnishingValue => f in FURNISHING_LABEL),
    possession: oneOf(g("possession"), ["ready", "under_construction"] as const),
    maxAge: num(g("maxAge"), 0, 200),
    minFloor: num(g("minFloor"), -5, 200),
    maxFloor: num(g("maxFloor"), -5, 200),
    maxTotalFloors: num(g("maxTotalFloors"), 1, 200),
    parking: flag(g("parking")),
    facing: list(g("facing")).filter((f): f is FacingValue => f in FACING_LABEL),
    gated: flag(g("gated")),
    amenities: list(g("amenities")),
    listedBy: oneOf(g("listedBy"), ["owner", "agent", "builder"] as const),
    verified: flag(g("verified")),
    maxDeposit: num(g("maxDeposit")),
    maxMaintenance: num(g("maxMaintenance")),
    availableBy: /^\d{4}-\d{2}-\d{2}$/.test(g("availableBy") ?? "") ? g("availableBy") : undefined,
    minLease: num(g("minLease"), 1, 1200),
    maxLease: num(g("maxLease"), 1, 1200),
    maxAdvance: num(g("maxAdvance")),
    usage: oneOf(g("usage"), ["residential", "commercial", "industrial", "agricultural", "any"] as const),
    lat: lat != null && lng != null ? lat : undefined,
    lng: lat != null && lng != null ? lng : undefined,
    radius: lat != null && lng != null ? (num(g("radius"), 0.2, 50) ?? 3) : undefined,
    place: g("place")?.slice(0, 120) || undefined,
    bbox,
    sort: oneOf(g("sort"), SORT_OPTIONS.map((s) => s.value)) ?? "recent",
    page: Math.max(1, Math.min(500, Math.floor(num(g("page")) ?? 1))),
    view: oneOf(g("view"), ["split", "list", "map"] as const),
  };
}

/** Serialise filters into a stable, shareable query string (defaults omitted). */
export function toQueryString(f: Partial<SearchFilters>): string {
  const p = new URLSearchParams();
  const set = (k: string, v: unknown) => {
    if (v == null || v === "" || v === false) return;
    if (Array.isArray(v)) {
      if (v.length) p.set(k, v.join(","));
      return;
    }
    p.set(k, v === true ? "1" : String(v));
  };
  set("purpose", f.purpose);
  set("sale", f.sale);
  set("type", f.type);
  set("group", f.group);
  set("loc", f.loc);
  set("q", f.q);
  set("minPrice", f.minPrice);
  set("maxPrice", f.maxPrice);
  set("bhk", f.bhk);
  set("beds", f.beds);
  set("baths", f.baths);
  set("minArea", f.minArea);
  set("maxArea", f.maxArea);
  set("furnishing", f.furnishing);
  set("possession", f.possession);
  set("maxAge", f.maxAge);
  set("minFloor", f.minFloor);
  set("maxFloor", f.maxFloor);
  set("maxTotalFloors", f.maxTotalFloors);
  set("parking", f.parking);
  set("facing", f.facing);
  set("gated", f.gated);
  set("amenities", f.amenities);
  set("listedBy", f.listedBy);
  set("verified", f.verified);
  set("maxDeposit", f.maxDeposit);
  set("maxMaintenance", f.maxMaintenance);
  set("availableBy", f.availableBy);
  set("minLease", f.minLease);
  set("maxLease", f.maxLease);
  set("maxAdvance", f.maxAdvance);
  set("usage", f.usage);
  if (f.lat != null && f.lng != null) {
    set("lat", f.lat.toFixed(5));
    set("lng", f.lng.toFixed(5));
    set("radius", f.radius);
    set("place", f.place);
  }
  if (f.bbox) set("bbox", f.bbox.map((n) => n.toFixed(5)).join(","));
  if (f.sort && f.sort !== "recent") set("sort", f.sort);
  if (f.page && f.page > 1) set("page", f.page);
  if (f.view && f.view !== "split") set("view", f.view);
  return p.toString();
}

export function searchUrl(f: Partial<SearchFilters>, base = "/search"): string {
  const qs = toQueryString(f);
  return qs ? `${base}?${qs}` : base;
}

/** Number of "advanced" filters in use (drives the badge on the Filters button). */
export function countAdvancedFilters(f: SearchFilters): number {
  const keys: (keyof SearchFilters)[] = [
    "beds",
    "baths",
    "minArea",
    "maxArea",
    "possession",
    "maxAge",
    "minFloor",
    "maxFloor",
    "maxTotalFloors",
    "parking",
    "gated",
    "listedBy",
    "verified",
    "maxDeposit",
    "maxMaintenance",
    "availableBy",
    "minLease",
    "maxLease",
    "maxAdvance",
    "usage",
    "sale",
  ];
  let n = keys.filter((k) => f[k] != null).length;
  n += f.furnishing.length ? 1 : 0;
  n += f.facing.length ? 1 : 0;
  n += f.amenities.length ? 1 : 0;
  return n;
}

export interface FilterChip {
  key: string;
  label: string;
  patch: Partial<SearchFilters>;
}

interface Lookup {
  localities: Map<string, string>;
  categories: Map<string, string>;
  amenities: Map<string, string>;
}

const priceRange = (min?: number, max?: number) =>
  min != null && max != null
    ? `${formatPrice(min)} – ${formatPrice(max)}`
    : min != null
      ? `Above ${formatPrice(min)}`
      : `Under ${formatPrice(max!)}`;

/** Human-readable removable chips for the active filters. */
export function activeFilterChips(f: SearchFilters, lookup: Lookup): FilterChip[] {
  const chips: FilterChip[] = [];
  if (f.purpose) chips.push({ key: "purpose", label: PURPOSE_LABEL[f.purpose], patch: { purpose: undefined, sale: undefined } });
  if (f.sale) chips.push({ key: "sale", label: `${SALE_TYPE_LABEL[f.sale]} properties`, patch: { sale: undefined } });
  for (const s of f.loc)
    chips.push({ key: `loc:${s}`, label: lookup.localities.get(s) ?? s, patch: { loc: f.loc.filter((x) => x !== s) } });
  for (const s of f.type)
    chips.push({ key: `type:${s}`, label: lookup.categories.get(s) ?? s, patch: { type: f.type.filter((x) => x !== s) } });
  if (f.group) chips.push({ key: "group", label: `${f.group[0].toUpperCase()}${f.group.slice(1)}`, patch: { group: undefined } });
  if (f.q) chips.push({ key: "q", label: `“${f.q}”`, patch: { q: undefined } });
  if (f.minPrice != null || f.maxPrice != null)
    chips.push({ key: "price", label: priceRange(f.minPrice, f.maxPrice), patch: { minPrice: undefined, maxPrice: undefined } });
  if (f.bhk.length) chips.push({ key: "bhk", label: `${f.bhk.map((b) => (b >= 5 ? "5+" : b)).join(", ")} BHK`, patch: { bhk: [] } });
  if (f.beds) chips.push({ key: "beds", label: `${f.beds}+ bedrooms`, patch: { beds: undefined } });
  if (f.baths) chips.push({ key: "baths", label: `${f.baths}+ bathrooms`, patch: { baths: undefined } });
  if (f.minArea != null || f.maxArea != null)
    chips.push({
      key: "area",
      label:
        f.minArea != null && f.maxArea != null
          ? `${formatArea(f.minArea)} – ${formatArea(f.maxArea)}`
          : f.minArea != null
            ? `Min ${formatArea(f.minArea)}`
            : `Max ${formatArea(f.maxArea!)}`,
      patch: { minArea: undefined, maxArea: undefined },
    });
  if (f.furnishing.length)
    chips.push({ key: "furnishing", label: f.furnishing.map((x) => FURNISHING_LABEL[x]).join(", "), patch: { furnishing: [] } });
  if (f.possession) chips.push({ key: "possession", label: POSSESSION_LABEL[f.possession], patch: { possession: undefined } });
  if (f.maxAge != null) chips.push({ key: "maxAge", label: f.maxAge === 0 ? "New construction" : `Under ${f.maxAge} yrs old`, patch: { maxAge: undefined } });
  if (f.minFloor != null || f.maxFloor != null)
    chips.push({ key: "floor", label: `Floor ${f.minFloor ?? 0}–${f.maxFloor ?? "any"}`, patch: { minFloor: undefined, maxFloor: undefined } });
  if (f.maxTotalFloors != null) chips.push({ key: "maxTotalFloors", label: `Up to ${f.maxTotalFloors} floors`, patch: { maxTotalFloors: undefined } });
  if (f.parking) chips.push({ key: "parking", label: "Parking available", patch: { parking: undefined } });
  if (f.facing.length) chips.push({ key: "facing", label: `${f.facing.map((x) => FACING_LABEL[x]).join(", ")} facing`, patch: { facing: [] } });
  if (f.gated) chips.push({ key: "gated", label: "Gated community", patch: { gated: undefined } });
  for (const a of f.amenities)
    chips.push({ key: `amenity:${a}`, label: lookup.amenities.get(a) ?? a, patch: { amenities: f.amenities.filter((x) => x !== a) } });
  if (f.listedBy) chips.push({ key: "listedBy", label: `${LISTED_BY_LABEL[f.listedBy]} listed`, patch: { listedBy: undefined } });
  if (f.verified) chips.push({ key: "verified", label: "Verified only", patch: { verified: undefined } });
  if (f.maxDeposit != null) chips.push({ key: "maxDeposit", label: `Deposit ≤ ${formatPrice(f.maxDeposit)}`, patch: { maxDeposit: undefined } });
  if (f.maxMaintenance != null)
    chips.push({ key: "maxMaintenance", label: `Maintenance ≤ ${formatPrice(f.maxMaintenance)}`, patch: { maxMaintenance: undefined } });
  if (f.availableBy) chips.push({ key: "availableBy", label: `Available by ${f.availableBy}`, patch: { availableBy: undefined } });
  if (f.minLease != null || f.maxLease != null)
    chips.push({ key: "lease", label: `Lease ${f.minLease ?? 1}–${f.maxLease ?? "any"} months`, patch: { minLease: undefined, maxLease: undefined } });
  if (f.maxAdvance != null) chips.push({ key: "maxAdvance", label: `Advance ≤ ${formatPrice(f.maxAdvance)}`, patch: { maxAdvance: undefined } });
  if (f.usage) chips.push({ key: "usage", label: `${USAGE_LABEL[f.usage]} use`, patch: { usage: undefined } });
  if (f.lat != null && f.lng != null)
    chips.push({
      key: "radius",
      label: `Within ${f.radius} km of ${f.place ?? "selected point"}`,
      patch: { lat: undefined, lng: undefined, radius: undefined, place: undefined },
    });
  if (f.bbox) chips.push({ key: "bbox", label: "Map area", patch: { bbox: undefined } });
  return chips;
}

/** Remove everything except presentation settings. */
export function clearedFilters(f: SearchFilters): SearchFilters {
  return { ...EMPTY_FILTERS, view: f.view, sort: f.sort };
}

/** Headline such as "3 BHK Apartments for Sale in Madhurawada". */
export function describeSearch(
  f: SearchFilters,
  names: { localities: string[]; categoryPlural?: string },
): string {
  const what = names.categoryPlural ?? (f.group === "commercial" ? "Commercial Properties" : "Properties");
  const bhk = f.bhk.length === 1 ? `${f.bhk[0] >= 5 ? "5+" : f.bhk[0]} BHK ` : "";
  const sale = f.sale ? `${SALE_TYPE_LABEL[f.sale]} ` : "";
  const purpose = f.purpose ? ` for ${f.purpose === "sale" ? "Sale" : f.purpose === "rent" ? "Rent" : "Lease"}` : "";
  const where =
    names.localities.length === 1
      ? names.localities[0]
      : names.localities.length > 1
        ? `${names.localities.slice(0, -1).join(", ")} & ${names.localities.at(-1)}`
        : f.place
          ? `near ${f.place}`
          : "Vizag";
  return `${sale}${bhk}${what}${purpose} ${where.startsWith("near") ? "" : "in "}${where}`;
}
