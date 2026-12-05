"use client";

import { House } from "lucide-react";
import { useRef, useState } from "react";
import type { SortValue } from "@/lib/constants";
import type { PropertyCard as Card } from "@/lib/data/properties";
import { api } from "@/lib/client/api";
import { cn } from "@/lib/format";
import { PropertyCard, PropertyCardSkeleton } from "../property/property-card";
import { EmptyState } from "../ui/misc";

const TABS: { value: SortValue; label: string }[] = [
  { value: "recent", label: "Recently added" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "views", label: "Most viewed" },
];

export function RecentProperties({ initial }: { initial: Card[] }) {
  const [sort, setSort] = useState<SortValue>("recent");
  const [items, setItems] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cacheRef = useRef(new Map<SortValue, Card[]>([["recent", initial]]));

  const choose = async (s: SortValue) => {
    setSort(s);
    setError(null);
    const hit = cacheRef.current.get(s);
    if (hit) return setItems(hit);
    setLoading(true);
    try {
      const res = await api<{ items: Card[] }>(`/api/properties/search?sort=${s}&pageSize=8`);
      const list = res.items.map((p) => ({ ...p, listedAt: new Date(p.listedAt) }));
      cacheRef.current.set(s, list);
      setItems(list);
    } catch {
      setError("Couldn't load properties. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="scrollbar-none -mx-1 mb-6 flex gap-2 overflow-x-auto px-1" role="tablist" aria-label="Sort properties">
        {TABS.map((tab) => (
          <button key={tab.value} role="tab" aria-selected={sort === tab.value} data-active={sort === tab.value} className="chip shrink-0" onClick={() => choose(tab.value)}>
            {tab.label}
          </button>
        ))}
      </div>
      {error ? (
        <EmptyState icon={<House size={24} />} title={error} />
      ) : items.length === 0 && !loading ? (
        <EmptyState icon={<House size={24} />} title="No listings yet">
          Approved listings will appear here.
        </EmptyState>
      ) : (
        <div className={cn("grid gap-5 sm:grid-cols-2 lg:grid-cols-4", loading && "opacity-60")} aria-busy={loading}>
          {loading && !items.length
            ? Array.from({ length: 4 }).map((_, i) => <PropertyCardSkeleton key={i} />)
            : items.map((p) => <PropertyCard key={p.id} p={p} />)}
        </div>
      )}
    </div>
  );
}
