import type { Metadata } from "next";
import { SearchExperience } from "@/components/search/search-experience";
import { parseSearchParams } from "@/lib/search/params";
import { loadSearch, loadSearchMeta } from "@/lib/search/load";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const filters = parseSearchParams(await searchParams);
  const { heading, total } = await loadSearchMeta(filters);
  return {
    title: heading,
    description: `${total} ${heading.toLowerCase()} on Mana Vizag Properties. Filter by budget, BHK and amenities, explore on the map and schedule visits.`,
    // Arbitrary filter combinations are shareable but not indexed — landing pages are the indexable versions.
    robots: { index: false, follow: true },
    alternates: { canonical: "/buy-properties-in-vizag" },
  };
}

export default async function SearchPage({ searchParams }: Props) {
  const raw = await searchParams;
  const filters = parseSearchParams(raw);
  const data = await loadSearch(filters);
  return (
    <SearchExperience
      filters={filters}
      result={data.result}
      markers={data.markers}
      categories={data.categories}
      localities={data.localities}
      amenities={data.amenities}
      boundaries={data.boundaries}
      heading={data.heading}
      openFilters={raw.filters === "open"}
    />
  );
}
