"use client";

import { Link2, Trash } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useShortlist, useToast } from "../providers";

/** Remove one property from the comparison, or copy/share/clear the comparison. */
export function CompareActions({ ids, remove }: { ids: string[]; remove?: string }) {
  const router = useRouter();
  const toast = useToast();
  const { compare, toggleCompare, clearCompare } = useShortlist();

  if (remove) {
    return (
      <button
        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-subtle hover:text-danger"
        onClick={() => {
          if (compare.includes(remove)) toggleCompare(remove);
          const rest = ids.filter((x) => x !== remove);
          router.push(rest.length ? `/compare?ids=${rest.join(",")}` : "/compare");
        }}
      >
        <Trash size={12} /> Remove
      </button>
    );
  }
  return (
    <div className="flex gap-2">
      <button
        className="btn btn-outline btn-sm"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(window.location.href);
            toast("Comparison link copied.", "success");
          } catch {
            toast("Couldn't copy the link.", "error");
          }
        }}
      >
        <Link2 size={15} /> Copy link
      </button>
      <button
        className="btn btn-outline btn-sm"
        onClick={() => {
          clearCompare();
          router.push("/compare");
        }}
      >
        Clear all
      </button>
    </div>
  );
}

/** /compare without ids: load the user's current comparison selection. */
export function CompareFromTray() {
  const router = useRouter();
  const { compare } = useShortlist();
  useEffect(() => {
    if (compare.length) router.replace(`/compare?ids=${compare.join(",")}`);
  }, [compare, router]);
  return null;
}
