import { PropertyCardSkeleton } from "@/components/property/property-card";

export default function Loading() {
  return (
    <div className="container-page pt-6" aria-busy="true" aria-label="Loading properties">
      <div className="skeleton h-11 w-full" />
      <div className="skeleton mt-6 h-8 w-80" />
      <div className="skeleton mt-5 h-[300px] w-full rounded-3xl sm:h-[420px]" />
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <PropertyCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
