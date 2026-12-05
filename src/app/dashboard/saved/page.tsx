import { Heart } from "lucide-react";
import Link from "next/link";
import { PropertyCard } from "@/components/property/property-card";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { pageUser } from "@/lib/auth/page";
import { getCardsByIds } from "@/lib/data/properties";
import { getFavouriteIds } from "@/lib/data/user";

export const metadata = { title: "Saved properties" };

export default async function SavedPage() {
  const user = await pageUser("/dashboard/saved");
  const ids = await getFavouriteIds(user.id);
  const cards = await getCardsByIds(ids.reverse(), true);
  const unavailable = ids.length - cards.length;
  return (
    <div>
      <PageHeader eyebrow="Wishlist" title="Saved properties" actions={cards.length > 1 ? <Link href={`/compare?ids=${cards.slice(0, 4).map((c) => c.id).join(",")}`} className="btn btn-outline">Compare saved</Link> : undefined}>
        {cards.length} saved {cards.length === 1 ? "property" : "properties"}
        {unavailable > 0 && ` · ${unavailable} no longer available`}
      </PageHeader>
      {cards.length === 0 ? (
        <EmptyState
          icon={<Heart size={26} />}
          title="Nothing saved yet"
          action={
            <Link href="/search" className="btn btn-primary">
              Browse properties
            </Link>
          }
        >
          Tap the heart on any property to save it here.
        </EmptyState>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((p) => (
            <PropertyCard key={p.id} p={p} />
          ))}
        </div>
      )}
    </div>
  );
}
