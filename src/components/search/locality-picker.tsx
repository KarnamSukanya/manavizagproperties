"use client";

import { LoaderCircle, LocateFixed, MapPin, Navigation, Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { api } from "@/lib/client/api";
import { cn } from "@/lib/format";

export interface LocalityChoice {
  slug: string;
  name: string;
  count: number;
  zone?: string | null;
}
export interface PlaceChoice {
  lat: number;
  lng: number;
  label: string;
}

type Option =
  | { kind: "locality"; key: string; locality: LocalityChoice }
  | { kind: "city"; key: string }
  | { kind: "address"; key: string; query: string }
  | { kind: "place"; key: string; place: PlaceChoice };

const MAX = 5;

/**
 * Multi-locality autocomplete. Free text that isn't a known locality can be looked up as an
 * address (geocoded via /api/geocode) to search around a specific point.
 */
export function LocalityPicker({
  localities,
  selected,
  onChange,
  onPlace,
  place,
  onClearPlace,
  placeholder = "Search locality, area or address in Vizag",
  className,
  inputClassName,
  autoFocus,
}: {
  localities: LocalityChoice[];
  selected: string[];
  onChange: (slugs: string[]) => void;
  onPlace?: (p: PlaceChoice) => void;
  place?: string | null;
  onClearPlace?: () => void;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  autoFocus?: boolean;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [geo, setGeo] = useState<{ loading: boolean; results: PlaceChoice[] | null; error?: string }>({ loading: false, results: null });
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const bySlug = useMemo(() => new Map(localities.map((l) => [l.slug, l])), [localities]);

  const options: Option[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const opts: Option[] = [];
    if (geo.results) {
      geo.results.forEach((p, i) => opts.push({ kind: "place", key: `place-${i}`, place: p }));
      return opts;
    }
    if (!q || "vizag visakhapatnam city".includes(q)) opts.push({ kind: "city", key: "city" });
    const matches = localities
      .filter((l) => !selected.includes(l.slug) && (!q || l.name.toLowerCase().includes(q)))
      .sort((a, b) => Number(b.name.toLowerCase().startsWith(q)) - Number(a.name.toLowerCase().startsWith(q)) || b.count - a.count)
      .slice(0, q ? 8 : 10);
    matches.forEach((l) => opts.push({ kind: "locality", key: l.slug, locality: l }));
    if (onPlace && q.length >= 3) opts.push({ kind: "address", key: "address", query: query.trim() });
    return opts;
  }, [query, localities, selected, geo.results, onPlace]);

  useEffect(() => setCursor(0), [query, geo.results]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) {
        setOpen(false);
        setGeo({ loading: false, results: null });
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const lookupAddress = async (q: string) => {
    setGeo({ loading: true, results: null });
    try {
      const data = await api<{ results: PlaceChoice[] }>(`/api/geocode?q=${encodeURIComponent(q)}`);
      setGeo({ loading: false, results: data.results, error: data.results.length ? undefined : "No matching address found in Vizag." });
    } catch (e) {
      setGeo({ loading: false, results: [], error: e instanceof Error ? e.message : "Address search is unavailable." });
    }
  };

  const choose = (o: Option) => {
    if (o.kind === "locality") {
      if (selected.length >= MAX) return;
      onChange([...selected, o.locality.slug]);
      setQuery("");
      input.current?.focus();
    } else if (o.kind === "city") {
      onChange([]);
      onClearPlace?.();
      setQuery("");
      setOpen(false);
    } else if (o.kind === "address") {
      void lookupAddress(o.query);
    } else if (o.kind === "place") {
      onPlace?.(o.place);
      setQuery("");
      setGeo({ loading: false, results: null });
      setOpen(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setCursor((c) => Math.min(c + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (e.key === "Enter") {
      if (open && options[cursor]) {
        e.preventDefault();
        choose(options[cursor]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
      setGeo({ loading: false, results: null });
    } else if (e.key === "Backspace" && !query && selected.length) {
      onChange(selected.slice(0, -1));
    }
  };

  const activeKey = open && options[cursor] ? `${id}-${options[cursor].key}` : undefined;

  return (
    <div ref={wrap} className={cn("relative", className)}>
      <div
        className={cn(
          "flex min-h-11 w-full flex-wrap items-center gap-1.5 rounded-xl border border-line bg-s1 px-2.5 py-1.5 transition focus-within:border-accent focus-within:shadow-[0_0_0_3px_rgb(168_224_214/0.55)]",
          inputClassName,
        )}
        onClick={() => input.current?.focus()}
      >
        <Search size={18} className="ml-0.5 shrink-0 text-subtle" aria-hidden />
        {place && (
          <span className="inline-flex h-7 items-center gap-1 rounded-lg bg-coral/25 pl-2 pr-1 text-[13px] font-semibold">
            <Navigation size={13} /> Near {place}
            <button type="button" className="grid size-5 place-items-center rounded hover:bg-black/10" onClick={onClearPlace} aria-label={`Remove ${place}`}>
              <X size={13} />
            </button>
          </span>
        )}
        {selected.map((slug) => (
          <span key={slug} className="inline-flex h-7 items-center gap-1 rounded-lg bg-mint pl-2 pr-1 text-[13px] font-semibold text-on">
            {bySlug.get(slug)?.name ?? slug}
            <button
              type="button"
              className="grid size-5 place-items-center rounded hover:bg-black/10"
              onClick={(e) => {
                e.stopPropagation();
                onChange(selected.filter((s) => s !== slug));
              }}
              aria-label={`Remove ${bySlug.get(slug)?.name ?? slug}`}
            >
              <X size={13} />
            </button>
          </span>
        ))}
        <input
          ref={input}
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeKey}
          aria-label="Location or locality"
          autoComplete="off"
          autoFocus={autoFocus}
          className="h-8 min-w-[8rem] flex-1 bg-transparent px-1 text-[15px] outline-none placeholder:text-subtle"
          placeholder={selected.length || place ? (selected.length >= MAX ? "Maximum 5 localities" : "Add another locality") : placeholder}
          value={query}
          disabled={selected.length >= MAX && !query}
          onChange={(e) => {
            setQuery(e.target.value);
            setGeo({ loading: false, results: null });
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
      </div>

      {open && (options.length > 0 || geo.loading || geo.error) && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Suggestions"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-[1200] max-h-80 animate-fade-up overflow-y-auto rounded-2xl border border-line bg-s1 p-1.5 shadow-[var(--shadow-lift)]"
        >
          {geo.loading && (
            <li className="flex items-center gap-2 px-3 py-3 text-sm text-muted">
              <LoaderCircle size={16} className="animate-spin" /> Searching addresses…
            </li>
          )}
          {geo.error && <li className="px-3 py-3 text-sm text-muted">{geo.error}</li>}
          {options.map((o, i) => (
            <li
              key={o.key}
              id={`${id}-${o.key}`}
              role="option"
              aria-selected={i === cursor}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(o)}
              onMouseEnter={() => setCursor(i)}
              className={cn("flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm", i === cursor && "bg-s2")}
            >
              {o.kind === "locality" && (
                <>
                  <MapPin size={16} className="shrink-0 text-accent" />
                  <span className="flex-1 font-semibold">
                    {o.locality.name}
                    {o.locality.zone && <span className="ml-2 text-xs font-medium text-subtle">{o.locality.zone} Vizag</span>}
                  </span>
                  <span className="text-xs font-semibold text-subtle">
                    {o.locality.count} {o.locality.count === 1 ? "listing" : "listings"}
                  </span>
                </>
              )}
              {o.kind === "city" && (
                <>
                  <LocateFixed size={16} className="shrink-0 text-accent" />
                  <span className="flex-1 font-semibold">All of Visakhapatnam</span>
                </>
              )}
              {o.kind === "address" && (
                <>
                  <Navigation size={16} className="shrink-0 text-coral" />
                  <span className="flex-1">
                    Search <b>“{o.query}”</b> as an address
                  </span>
                </>
              )}
              {o.kind === "place" && (
                <>
                  <Navigation size={16} className="shrink-0 text-coral" />
                  <span className="line-clamp-2 flex-1">{o.place.label}</span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
