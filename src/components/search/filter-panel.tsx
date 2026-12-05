"use client";

import { useEffect, useState } from "react";
import {
  BUDGETS,
  FACING_LABEL,
  FURNISHING_LABEL,
  LISTED_BY_LABEL,
  POSSESSION_LABEL,
  USAGE_LABEL,
  type Purpose,
} from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import { clearedFilters, toQueryString, type SearchFilters } from "@/lib/search/params";
import { cn } from "@/lib/format";
import { Modal } from "../ui/modal";
import { Spinner } from "../ui/misc";

interface Option {
  slug: string;
  name: string;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-line py-5 first:pt-0 last:border-0">
      <legend className="mb-3 text-sm font-bold">{title}</legend>
      {children}
    </fieldset>
  );
}

function ChipGroup<T extends string | number>({
  options,
  value,
  onChange,
  multiple,
}: {
  options: { value: T; label: string }[];
  value: T[];
  onChange: (v: T[]) => void;
  multiple?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button
            key={String(o.value)}
            type="button"
            className="chip"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((v) => v !== o.value) : multiple ? [...value, o.value] : [o.value])}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

const numOrUndef = (v: string) => (v === "" ? undefined : Math.max(0, Number(v)));

function NumberInput({ label, value, onChange, placeholder, suffix }: { label: string; value?: number; onChange: (v?: number) => void; placeholder?: string; suffix?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-muted">{label}</span>
      <span className="relative block">
        <input
          type="number"
          inputMode="numeric"
          min={0}
          className="input pr-12"
          value={value ?? ""}
          placeholder={placeholder}
          onChange={(e) => onChange(numOrUndef(e.target.value))}
        />
        {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-subtle">{suffix}</span>}
      </span>
    </label>
  );
}

function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-1.5">
      <span>
        <span className="text-sm font-semibold">{label}</span>
        {hint && <span className="block text-xs text-subtle">{hint}</span>}
      </span>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-6 w-11 shrink-0 rounded-full bg-s3 transition after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-accent peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-accent" />
    </label>
  );
}

export function FilterPanel({
  open,
  onClose,
  filters,
  onApply,
  categories,
  amenities,
}: {
  open: boolean;
  onClose: () => void;
  filters: SearchFilters;
  onApply: (f: SearchFilters) => void;
  categories: (Option & { group: string })[];
  amenities: Option[];
}) {
  const [d, setD] = useState<SearchFilters>(filters);
  const [count, setCount] = useState<number | null>(null);
  const [counting, setCounting] = useState(false);

  useEffect(() => {
    if (open) setD(filters);
  }, [open, filters]);

  // Live result count for the Apply button
  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    setCounting(true);
    const id = setTimeout(() => {
      fetch(`/api/properties/search?countOnly=1&${toQueryString({ ...d, page: 1 })}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((j: { total?: number }) => setCount(typeof j.total === "number" ? j.total : null))
        .catch(() => {})
        .finally(() => setCounting(false));
    }, 300);
    return () => {
      clearTimeout(id);
      ctrl.abort();
    };
  }, [d, open]);

  const set = (patch: Partial<SearchFilters>) => setD((prev) => ({ ...prev, ...patch }));
  const purpose = d.purpose;
  const groups: Record<string, string> = { residential: "Residential", commercial: "Commercial", land: "Land", other: "Other" };

  return (
    <Modal
      open={open}
      onClose={onClose}
      variant="drawer"
      title="Filters"
      description="Combine any filters — results and map markers update together."
      footer={
        <div className="flex items-center gap-3">
          <button type="button" className="btn btn-ghost" onClick={() => setD(clearedFilters(d))}>
            Clear all
          </button>
          <button
            type="button"
            className="btn btn-primary flex-1"
            onClick={() => {
              onApply({ ...d, page: 1 });
              onClose();
            }}
          >
            {counting ? <Spinner size={16} /> : null}
            {count == null ? "Apply filters" : count === 0 ? "No matches — apply anyway" : `Show ${formatNumber(count)} ${count === 1 ? "property" : "properties"}`}
          </button>
        </div>
      }
    >
      <Section title="Looking to">
        <ChipGroup<Purpose | "any">
          options={[
            { value: "any", label: "Any" },
            { value: "sale", label: "Buy" },
            { value: "rent", label: "Rent" },
            { value: "lease", label: "Lease" },
          ]}
          value={[purpose ?? "any"]}
          onChange={([v]) => set({ purpose: v === "any" ? undefined : v, sale: v === "sale" || v === "any" ? d.sale : undefined, minPrice: undefined, maxPrice: undefined })}
        />
        {(purpose === "sale" || !purpose) && (
          <div className="mt-3">
            <ChipGroup<"any" | "new" | "resale">
              options={[
                { value: "any", label: "New & resale" },
                { value: "new", label: "New properties" },
                { value: "resale", label: "Resale" },
              ]}
              value={[d.sale ?? "any"]}
              onChange={([v]) => set({ sale: v === "any" ? undefined : v, purpose: v === "any" ? d.purpose : "sale" })}
            />
          </div>
        )}
      </Section>

      <Section title="Property type">
        {Object.entries(groups).map(([g, label]) => {
          const opts = categories.filter((c) => c.group === g);
          if (!opts.length) return null;
          return (
            <div key={g} className="mb-3 last:mb-0">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">{label}</p>
              <ChipGroup options={opts.map((c) => ({ value: c.slug, label: c.name }))} value={d.type} onChange={(type) => set({ type })} multiple />
            </div>
          );
        })}
      </Section>

      <Section title={purpose === "sale" || !purpose ? "Budget" : "Monthly budget"}>
        <div className="grid grid-cols-2 gap-3">
          <NumberInput label="Minimum (₹)" value={d.minPrice} onChange={(minPrice) => set({ minPrice })} placeholder="No min" />
          <NumberInput label="Maximum (₹)" value={d.maxPrice} onChange={(maxPrice) => set({ maxPrice })} placeholder="No max" />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {BUDGETS[purpose ?? "sale"].map((b) => (
            <button
              key={b.label}
              type="button"
              className="chip h-8 text-xs"
              aria-pressed={d.minPrice === b.min && d.maxPrice === b.max}
              onClick={() => set({ minPrice: b.min, maxPrice: b.max })}
            >
              {b.label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="BHK & rooms">
        <ChipGroup
          options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: n === 5 ? "5+ BHK" : `${n} BHK` }))}
          value={d.bhk}
          onChange={(bhk) => set({ bhk })}
          multiple
        />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <label>
            <span className="mb-1 block text-xs font-semibold text-muted">Bedrooms (min)</span>
            <select className="input" value={d.beds ?? ""} onChange={(e) => set({ beds: numOrUndef(e.target.value) })}>
              <option value="">Any</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}+
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-muted">Bathrooms (min)</span>
            <select className="input" value={d.baths ?? ""} onChange={(e) => set({ baths: numOrUndef(e.target.value) })}>
              <option value="">Any</option>
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n}+
                </option>
              ))}
            </select>
          </label>
        </div>
      </Section>

      <Section title="Area">
        <div className="grid grid-cols-2 gap-3">
          <NumberInput label="Minimum" value={d.minArea} onChange={(minArea) => set({ minArea })} suffix="sq.ft" />
          <NumberInput label="Maximum" value={d.maxArea} onChange={(maxArea) => set({ maxArea })} suffix="sq.ft" />
        </div>
        <p className="mt-2 text-xs text-subtle">Built-up area for buildings, plot area for land. 1 sq. yard = 9 sq.ft.</p>
      </Section>

      <Section title="Furnishing & possession">
        <ChipGroup
          options={Object.entries(FURNISHING_LABEL).map(([value, label]) => ({ value: value as keyof typeof FURNISHING_LABEL, label }))}
          value={d.furnishing}
          onChange={(furnishing) => set({ furnishing })}
          multiple
        />
        <div className="mt-3">
          <ChipGroup<"any" | keyof typeof POSSESSION_LABEL>
            options={[{ value: "any", label: "Any status" }, ...Object.entries(POSSESSION_LABEL).map(([value, label]) => ({ value: value as keyof typeof POSSESSION_LABEL, label }))]}
            value={[d.possession ?? "any"]}
            onChange={([v]) => set({ possession: v === "any" ? undefined : v })}
          />
        </div>
        <label className="mt-4 block">
          <span className="mb-1 block text-xs font-semibold text-muted">Property age</span>
          <select className="input" value={d.maxAge ?? ""} onChange={(e) => set({ maxAge: numOrUndef(e.target.value) })}>
            <option value="">Any age</option>
            <option value="0">New construction</option>
            <option value="1">Up to 1 year</option>
            <option value="5">Up to 5 years</option>
            <option value="10">Up to 10 years</option>
            <option value="20">Up to 20 years</option>
          </select>
        </label>
      </Section>

      <Section title="Floor">
        <div className="grid grid-cols-3 gap-3">
          <NumberInput label="Floor from" value={d.minFloor} onChange={(minFloor) => set({ minFloor })} placeholder="0" />
          <NumberInput label="Floor to" value={d.maxFloor} onChange={(maxFloor) => set({ maxFloor })} placeholder="Any" />
          <NumberInput label="Max total floors" value={d.maxTotalFloors} onChange={(maxTotalFloors) => set({ maxTotalFloors })} placeholder="Any" />
        </div>
      </Section>

      <Section title="Features">
        <Toggle label="Parking available" checked={Boolean(d.parking)} onChange={(v) => set({ parking: v || undefined })} />
        <Toggle label="Gated community" checked={Boolean(d.gated)} onChange={(v) => set({ gated: v || undefined })} />
        <Toggle
          label="Verified listings only"
          hint="Details checked by our team"
          checked={Boolean(d.verified)}
          onChange={(v) => set({ verified: v || undefined })}
        />
        <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-subtle">Facing</p>
        <ChipGroup
          options={Object.entries(FACING_LABEL).map(([value, label]) => ({ value: value as keyof typeof FACING_LABEL, label }))}
          value={d.facing}
          onChange={(facing) => set({ facing })}
          multiple
        />
      </Section>

      <Section title="Amenities">
        <ChipGroup options={amenities.map((a) => ({ value: a.slug, label: a.name }))} value={d.amenities} onChange={(a) => set({ amenities: a })} multiple />
      </Section>

      <Section title="Listed by">
        <ChipGroup<"any" | keyof typeof LISTED_BY_LABEL>
          options={[{ value: "any", label: "Anyone" }, ...Object.entries(LISTED_BY_LABEL).map(([value, label]) => ({ value: value as keyof typeof LISTED_BY_LABEL, label }))]}
          value={[d.listedBy ?? "any"]}
          onChange={([v]) => set({ listedBy: v === "any" ? undefined : v })}
        />
      </Section>

      {purpose === "rent" && (
        <Section title="Rental terms">
          <div className="grid grid-cols-2 gap-3">
            <NumberInput label="Max security deposit (₹)" value={d.maxDeposit} onChange={(maxDeposit) => set({ maxDeposit })} />
            <NumberInput label="Max maintenance (₹/month)" value={d.maxMaintenance} onChange={(maxMaintenance) => set({ maxMaintenance })} />
          </div>
          <label className="mt-3 block">
            <span className="mb-1 block text-xs font-semibold text-muted">Available by</span>
            <input type="date" className="input" value={d.availableBy ?? ""} onChange={(e) => set({ availableBy: e.target.value || undefined })} />
          </label>
        </Section>
      )}

      {purpose === "lease" && (
        <Section title="Lease terms">
          <div className="grid grid-cols-2 gap-3">
            <NumberInput label="Lease from" value={d.minLease} onChange={(minLease) => set({ minLease })} suffix="months" />
            <NumberInput label="Lease up to" value={d.maxLease} onChange={(maxLease) => set({ maxLease })} suffix="months" />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <NumberInput label="Max advance (₹)" value={d.maxAdvance} onChange={(maxAdvance) => set({ maxAdvance })} />
            <label>
              <span className="mb-1 block text-xs font-semibold text-muted">Property usage</span>
              <select className="input" value={d.usage ?? ""} onChange={(e) => set({ usage: (e.target.value || undefined) as SearchFilters["usage"] })}>
                <option value="">Any</option>
                {Object.entries(USAGE_LABEL)
                  .filter(([k]) => k !== "any")
                  .map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
              </select>
            </label>
          </div>
        </Section>
      )}
      <p className={cn("pb-2 text-xs text-subtle", !purpose && "pt-1")}>
        Tip: choose Rent or Lease above to see deposit, maintenance and lease-term filters.
      </p>
    </Modal>
  );
}
