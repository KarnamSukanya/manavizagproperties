import type { Metadata } from "next";
import { SearchExperience } from "@/components/search/search-experience";
import { parseSearchParams } from "@/lib/search/params";
import { loadSearch } from "@/lib/search/load";

export const metadata: Metadata = {
  title: "Explore Vizag Properties on the Map",
  description:
    "Interactive map of properties for sale, rent and lease across Visakhapatnam. Pan and zoom to discover listings, search around a point or near you.",
  alternates: { canonical: "/map" },
};

export default async function MapPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = parseSearchParams(await searchParams);
  const data = await loadSearch(filters, 16);
  return (
    <SearchExperience
      layout="map"
      basePath="/map"
      filters={filters}
      result={data.result}
      markers={data.markers}
      categories={data.categories}
      localities={data.localities}
      amenities={data.amenities}
      boundaries={data.boundaries}
      heading={data.heading}
    />
  );
}
