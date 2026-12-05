"use client";

import { Scale, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MAX_COMPARE } from "@/lib/constants";
import { cn } from "@/lib/format";
import { useShortlist } from "../providers";

export function CompareTray() {
  const { compare, clearCompare } = useShortlist();
  const pathname = usePathname();
  if (!compare.length || pathname.startsWith("/compare") || pathname.startsWith("/admin")) return null;
  const onProperty = pathname.startsWith("/property/");
  return (
    <div
      className={cn(
        "fixed left-1/2 z-[1050] -translate-x-1/2 animate-fade-up",
        onProperty ? "bottom-24 lg:bottom-5" : "bottom-5",
      )}
    >
      <div className="flex items-center gap-2 rounded-full border border-line bg-fg py-1.5 pl-4 pr-1.5 text-bg shadow-[var(--shadow-lift)]">
        <Scale size={17} aria-hidden />
        <span className="text-sm font-semibold">
          {compare.length}/{MAX_COMPARE} to compare
        </span>
        <Link href={`/compare?ids=${compare.join(",")}`} className="btn btn-primary btn-sm ml-1 rounded-full">
          Compare
        </Link>
        <button className="grid size-8 place-items-center rounded-full hover:bg-white/10" onClick={clearCompare} aria-label="Clear comparison">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
