import { ArrowRight, Compass, Eye, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About Mana Vizag Properties",
  description: "Mana Vizag Properties is a property marketplace focused on Visakhapatnam — built to make finding, listing and visiting properties simple and transparent.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="container-page py-12">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="eyebrow mb-3">About us</p>
          <h1 className="text-4xl font-extrabold sm:text-5xl">A property marketplace made for Vizag</h1>
          <p className="mt-5 text-lg leading-relaxed text-muted">
            “Mana” means “ours” in Telugu. Mana Vizag Properties is built for the people of Visakhapatnam — a single place to search, compare and visit flats, houses, villas,
            plots and commercial spaces across the city, and for owners and agents to list them.
          </p>
          <p className="mt-4 leading-relaxed text-muted">
            We focus on one city so we can organise listings the way locals think about it: by neighbourhood, on a real map, with prices in rupees and areas in the units
            people actually use — square feet, square yards and acres.
          </p>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem]">
          <Image src="/images/sample/living-1.jpg" alt="" fill sizes="(min-width: 1024px) 600px, 100vw" className="object-cover" />
        </div>
      </div>

      <div className="mt-16 grid gap-4 md:grid-cols-3">
        {[
          [Compass, "Local first", "Every listing is tied to a Vizag locality and pinned at its real location on the map."],
          [Eye, "Transparent", "Verified listings are clearly marked, and we never show fabricated reviews, badges or statistics."],
          [ShieldCheck, "Reviewed", "Every new listing is reviewed by our team before it appears in search, and anyone can report a suspicious listing."],
        ].map(([Icon, title, text]) => {
          const I = Icon as typeof Compass;
          return (
            <div key={title as string} className="card p-6">
              <I size={24} className="text-accent" />
              <h2 className="mt-4 text-lg font-bold">{title as string}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{text as string}</p>
            </div>
          );
        })}
      </div>

      <div className="card mt-16 p-8">
        <h2 className="text-2xl font-extrabold">What we are — and aren&apos;t</h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-muted">
          Mana Vizag Properties is a discovery and listing platform. We help buyers and tenants find properties and contact owners, agents and builders directly, and we help
          everyone agree a time to visit. Enquiries and visit requests are not offers, bookings or agreements to buy or rent, and we do not collect payments for properties.
          Always inspect a property and verify ownership documents independently before any transaction.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/search" className="btn btn-primary">
            Explore properties <ArrowRight size={16} />
          </Link>
          <Link href="/list-property" className="btn btn-outline">
            List your property
          </Link>
        </div>
      </div>
    </div>
  );
}
