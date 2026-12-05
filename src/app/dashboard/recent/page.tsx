import { History } from "lucide-react";
import Link from "next/link";
import { PropertyCard } from "@/components/property/property-card";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { pageUser } from "@/lib/auth/page";
import { getCardsByIds } from "@/lib/data/properties";
import { getRecentlyViewedIds } from "@/lib/data/user";

export const metadata = { title: "Recently viewed" };

export default async function RecentPage() {
  const user = await pageUser("/dashboard/recent");
  const cards = await getCardsByIds(await getRecentlyViewedIds(user.id), true);
  return (
    <div>
      <PageHeader eyebrow="History" title="Recently viewed" />
      {cards.length === 0 ? (
        <EmptyState icon={<History size={26} />} title="No recently viewed properties" action={<Link href="/search" className="btn btn-primary">Start exploring</Link>} />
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
