"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BUDGETS, type Purpose } from "@/lib/constants";
import { cn } from "@/lib/format";
import { searchUrl } from "@/lib/search/params";
import { LocalityPicker, type LocalityChoice, type PlaceChoice } from "../search/locality-picker";

interface Cat {
  slug: string;
  name: string;
  pluralName: string;
  group: string;
  hasBedrooms: boolean;
}

export function HeroSearch({ localities, categories }: { localities: LocalityChoice[]; categories: Cat[] }) {
  const router = useRouter();
  const [purpose, setPurpose] = useState<Purpose>("sale");
  const [sale, setSale] = useState<"" | "new" | "resale">("");
  const [loc, setLoc] = useState<string[]>([]);
  const [place, setPlace] = useState<PlaceChoice | null>(null);
  const [type, setType] = useState("");
  const [budget, setBudget] = useState("");
  const [bhk, setBhk] = useState("");

  const cat = categories.find((c) => c.slug === type);
  const bedroomsDisabled = Boolean(cat && !cat.hasBedrooms);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const b = budget ? BUDGETS[purpose][Number(budget)] : undefined;
    router.push(
      searchUrl({
        purpose,
        sale: purpose === "sale" && sale ? sale : undefined,
        loc,
        type: type ? [type] : [],
        minPrice: b?.min,
        maxPrice: b?.max,
        bhk: bhk && !bedroomsDisabled ? [Number(bhk)] : [],
        lat: place?.lat,
        lng: place?.lng,
        radius: place ? 2 : undefined,
        place: place?.label.split(",")[0],
      }),
    );
  };

  const groups: Record<string, string> = { residential: "Residential", commercial: "Commercial", land: "Land", other: "Other" };

  return (
    <form onSubmit={submit} className="rounded-[1.75rem] border border-white/40 bg-s1/95 p-3 shadow-[var(--shadow-lift)] backdrop-blur-xl sm:p-4" role="search" aria-label="Property search">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-3">
        <div className="flex rounded-xl bg-s2 p-1" role="tablist" aria-label="I want to">
          {(["sale", "rent", "lease"] as Purpose[]).map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={purpose === p}
              onClick={() => {
                setPurpose(p);
                setBudget("");
              }}
              className={cn("h-9 rounded-lg px-5 text-sm font-bold transition", purpose === p ? "bg-s1 text-fg shadow-sm" : "text-muted hover:text-fg")}
            >
              {p === "sale" ? "Buy" : p === "rent" ? "Rent" : "Lease"}
            </button>
          ))}
        </div>
        {purpose === "sale" && (
          <div className="flex gap-1.5" role="radiogroup" aria-label="New or resale">
            {(
              [
                ["", "All"],
                ["new", "New"],
                ["resale", "Resale"],
              ] as const
            ).map(([v, label]) => (
              <button key={v} type="button" role="radio" aria-checked={sale === v} onClick={() => setSale(v)} className="chip h-8 px-3 text-xs" aria-pressed={sale === v}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-2.5 lg:grid-cols-[minmax(0,2.2fr)_1fr_1fr_0.8fr_auto]">
        <LocalityPicker
          localities={localities}
          selected={loc}
          onChange={(s) => {
            setLoc(s);
            if (s.length) setPlace(null);
          }}
          onPlace={(p) => {
            setPlace(p);
            setLoc([]);
          }}
          place={place?.label.split(",")[0] ?? null}
          onClearPlace={() => setPlace(null)}
          inputClassName="min-h-12 bg-s1"
        />
        <select aria-label="Property type" className="input h-12" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All property types</option>
          {Object.entries(groups).map(([g, label]) => (
            <optgroup key={g} label={label}>
              {categories
                .filter((c) => c.group === g)
                .map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.pluralName}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <select aria-label="Budget" className="input h-12" value={budget} onChange={(e) => setBudget(e.target.value)}>
          <option value="">{purpose === "sale" ? "Any budget" : "Any monthly budget"}</option>
          {BUDGETS[purpose].map((b, i) => (
            <option key={b.label} value={i}>
              {b.label}
            </option>
          ))}
        </select>
        <select aria-label="Bedrooms" className="input h-12" value={bedroomsDisabled ? "" : bhk} onChange={(e) => setBhk(e.target.value)} disabled={bedroomsDisabled}>
          <option value="">{bedroomsDisabled ? "Bedrooms n/a" : "Any BHK"}</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {n === 5 ? "5+ BHK" : `${n} BHK`}
            </option>
          ))}
        </select>
        <button type="submit" className="btn btn-cta btn-lg h-12 px-6">
          <Search size={19} /> Search Properties
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-sm">
        <Link href="/search?filters=open" className="inline-flex items-center gap-1.5 font-semibold text-accent hover:underline">
          <SlidersHorizontal size={15} /> Advanced search
        </Link>
        <Link href="/map" className="font-semibold text-muted hover:text-fg">
          or explore everything on the map →
        </Link>
      </div>
    </form>
  );
}
