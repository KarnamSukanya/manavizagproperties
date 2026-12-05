import "server-only";
import {
  getFilterOptions,
  getLocalityBoundaries,
  logSearch,
  searchMarkers,
  searchProperties,
  type FilterOptions,
} from "@/lib/data/properties";
import { describeSearch, type SearchFilters } from "./params";

function headingFor(filters: SearchFilters, options: FilterOptions): string {
  const locNames = filters.loc.map((s) => options.localities.find((l) => l.slug === s)?.name).filter((n): n is string => Boolean(n));
  const cat = filters.type.length === 1 ? options.categories.find((c) => c.slug === filters.type[0]) : undefined;
  return describeSearch(filters, {
    localities: locNames,
    categoryPlural:
      cat?.pluralName ??
      (filters.type.length === 2 && filters.type.includes("independent-house") && filters.type.includes("villa")
        ? "Independent Houses & Villas"
        : filters.type.length > 1 && filters.type.every((t) => t.endsWith("plot"))
          ? "Plots"
          : undefined),
  });
}

/** Everything a search results page needs, fetched in parallel. */
export async function loadSearch(filters: SearchFilters, pageSize = 12) {
  const [result, markers, options, boundaries] = await Promise.all([
    searchProperties(filters, pageSize),
    searchMarkers(filters),
    getFilterOptions(),
    getLocalityBoundaries(filters.loc),
  ]);
  await logSearch(filters);
  return { result, markers, boundaries, heading: headingFor(filters, options), ...options };
}

/** Heading + count only (for <head> metadata). */
export async function loadSearchMeta(filters: SearchFilters) {
  const [result, options] = await Promise.all([searchProperties({ ...filters, page: 1 }, 1), getFilterOptions()]);
  return { heading: headingFor(filters, options), total: result.total };
}
