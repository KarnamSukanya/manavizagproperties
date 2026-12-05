// SEO landing page slugs, e.g. /apartments-for-sale-in-madhurawada, /rent-properties-in-vizag
import type { CategoryGroup, SearchFilters } from "./params";

interface Alias {
  type?: string[];
  group?: CategoryGroup;
}

const TYPE_ALIASES: Record<string, Alias> = {
  properties: {},
  "residential-properties": { group: "residential" },
  "commercial-properties": { group: "commercial" },
  "commercial-spaces": { group: "commercial" },
  apartments: { type: ["apartment"] },
  flats: { type: ["apartment"] },
  "apartments-and-flats": { type: ["apartment"] },
  "independent-houses": { type: ["independent-house"] },
  houses: { type: ["independent-house"] },
  villas: { type: ["villa"] },
  "independent-houses-and-villas": { type: ["independent-house", "villa"] },
  "houses-and-villas": { type: ["independent-house", "villa"] },
  plots: { type: ["residential-plot", "commercial-plot"] },
  "residential-plots": { type: ["residential-plot"] },
  "commercial-plots": { type: ["commercial-plot"] },
  "office-spaces": { type: ["office-space"] },
  offices: { type: ["office-space"] },
  shops: { type: ["shop"] },
  "shops-and-retail-spaces": { type: ["shop"] },
  "commercial-buildings": { type: ["commercial-building"] },
  warehouses: { type: ["warehouse"] },
  "industrial-properties": { type: ["industrial"] },
  "agricultural-land": { type: ["agricultural-land"] },
};

const PURPOSE_PREFIX: Record<string, Partial<SearchFilters>> = {
  buy: { purpose: "sale" },
  rent: { purpose: "rent" },
  lease: { purpose: "lease" },
  new: { purpose: "sale", sale: "new" },
  resale: { purpose: "sale", sale: "resale" },
};

export interface SeoParse {
  filters: Partial<SearchFilters>;
  /** locality slug, or null for city-wide */
  locality: string | null;
}

export function parseSeoSlug(slug: string): SeoParse | null {
  const s = slug.toLowerCase();
  const idx = s.lastIndexOf("-in-");
  if (idx <= 0) return null;
  const what = s.slice(0, idx);
  const where = s.slice(idx + 4);
  if (!/^[a-z0-9-]+$/.test(where)) return null;
  const locality = where === "vizag" || where === "visakhapatnam" ? null : where;

  let filters: Partial<SearchFilters> | null = null;
  // buy-properties, rent-properties, new-properties, resale-properties
  const pp = what.match(/^(buy|rent|lease|new|resale)-properties$/);
  if (pp) filters = { ...PURPOSE_PREFIX[pp[1]] };
  // apartments-for-sale, flats-for-rent, commercial-properties-for-lease
  const forMatch = !filters && what.match(/^(.+)-for-(sale|rent|lease)$/);
  if (forMatch && TYPE_ALIASES[forMatch[1]]) filters = { ...TYPE_ALIASES[forMatch[1]], purpose: forMatch[2] as SearchFilters["purpose"] };
  // new-apartments, resale-flats
  const prefixed = !filters && what.match(/^(new|resale)-(.+)$/);
  if (prefixed && TYPE_ALIASES[prefixed[2]]) filters = { ...TYPE_ALIASES[prefixed[2]], ...PURPOSE_PREFIX[prefixed[1]] };
  // apartments, villas, commercial-properties
  if (!filters && TYPE_ALIASES[what]) filters = { ...TYPE_ALIASES[what] };
  if (!filters) return null;
  if (locality) filters.loc = [locality];
  return { filters, locality };
}

/** Canonical landing slug for a simple filter combination (used by links and the sitemap). */
export function seoSlug(opts: { purpose?: "sale" | "rent" | "lease"; typeAlias?: string; locality?: string | null }): string {
  const where = opts.locality ?? "vizag";
  if (!opts.typeAlias) return `${opts.purpose ? { sale: "buy", rent: "rent", lease: "lease" }[opts.purpose] : ""}${opts.purpose ? "-" : ""}properties-in-${where}`;
  return `${opts.typeAlias}${opts.purpose ? `-for-${opts.purpose}` : ""}-in-${where}`;
}

export const SITEMAP_TYPE_ALIASES = ["apartments", "independent-houses", "villas", "plots", "commercial-properties", "office-spaces", "shops"];
