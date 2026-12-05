"use client";

import { Heart, Scale } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/format";
import { useShortlist } from "../providers";

export function FavouriteButton({ id, title, className, withLabel }: { id: string; title: string; className?: string; withLabel?: boolean }) {
  const { favourites, toggleFavourite } = useShortlist();
  const saved = favourites.has(id);
  const [bump, setBump] = useState(0);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${title} from wishlist` : `Save ${title} to wishlist`}
      title={saved ? "Saved to wishlist" : "Save to wishlist"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!saved) setBump((b) => b + 1);
        void toggleFavourite(id);
      }}
      className={cn(
        withLabel
          ? "btn btn-outline"
          : "grid size-10 place-items-center rounded-full bg-white/90 text-on shadow-sm backdrop-blur transition hover:bg-white dark:bg-s1/90 dark:text-fg",
        className,
      )}
    >
      <Heart
        key={bump}
        size={withLabel ? 18 : 19}
        className={cn(saved && "fill-coral text-coral", bump > 0 && saved && "animate-pop")}
        strokeWidth={2.2}
      />
      {withLabel && (saved ? "Saved" : "Add to wishlist")}
    </button>
  );
}

export function CompareButton({ id, title, className, withLabel }: { id: string; title: string; className?: string; withLabel?: boolean }) {
  const { compare, toggleCompare } = useShortlist();
  const active = compare.includes(id);
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={active ? `Remove ${title} from comparison` : `Add ${title} to comparison`}
      title={active ? "Remove from comparison" : "Add to comparison"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleCompare(id);
      }}
      className={cn(withLabel ? "btn btn-outline" : "btn btn-sm btn-icon size-9", active ? "btn-primary" : !withLabel && "btn-outline", className)}
    >
      <Scale size={17} />
      {withLabel && (active ? "In comparison" : "Compare")}
    </button>
  );
}
