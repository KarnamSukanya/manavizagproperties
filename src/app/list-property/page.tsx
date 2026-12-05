import { Check, Clock, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ListingWizard } from "@/components/listing/listing-wizard";
import { getCurrentUser } from "@/lib/auth/session";
import { wizardOptions } from "@/lib/data/listing-form";

export const metadata: Metadata = {
  title: "List Your Property in Vizag — Sell, Rent or Lease",
  description: "List your flat, house, villa, plot or commercial space in Visakhapatnam. A guided form, photo uploads, map location and direct enquiries.",
  alternates: { canonical: "/list-property" },
};

const STEPS = [
  "Choose sell, rent or lease",
  "Pick the property type",
  "Add details & amenities",
  "Set your price",
  "Pin the location on the map",
  "Upload photos, plans & documents",
  "Verify your mobile number",
  "Preview and submit",
];

export default async function ListPropertyPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="container-page grid gap-10 py-12 lg:grid-cols-[1.1fr_1fr] lg:py-16">
        <div>
          <p className="eyebrow">List your property</p>
          <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">Have a property to sell, rent or lease?</h1>
          <p className="mt-4 max-w-xl text-lg text-muted">
            Reach buyers and tenants across Vizag. The guided form takes about 5–10 minutes, and every listing is reviewed by our team before it goes live.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register?next=/list-property&role=owner" className="btn btn-cta btn-lg">
              Create a free account
            </Link>
            <Link href="/login?next=/list-property" className="btn btn-outline btn-lg">
              I already have an account
            </Link>
          </div>
          <ul className="mt-8 space-y-3 text-sm text-muted">
            <li className="flex gap-2">
              <ShieldCheck size={18} className="text-accent" /> Your mobile number stays private unless you choose to show it.
            </li>
            <li className="flex gap-2">
              <Clock size={18} className="text-accent" /> Save a draft at any step and finish later.
            </li>
          </ul>
        </div>
        <div className="card p-6 sm:p-8">
          <h2 className="font-bold">How it works</h2>
          <ol className="mt-5 space-y-3.5">
            {STEPS.map((s, i) => (
              <li key={s} className="flex items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-mint text-xs font-extrabold text-on">{i + 1}</span>
                <span className="font-medium">{s}</span>
                {i === STEPS.length - 1 && <Check size={16} className="ml-auto text-accent" />}
              </li>
            ))}
          </ol>
        </div>
      </div>
    );
  }

  const options = await wizardOptions();
  return (
    <div className="container-page max-w-5xl py-8 sm:py-10">
      <p className="eyebrow">List your property</p>
      <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Tell us about your property</h1>
      <p className="mb-8 mt-2 text-muted">Takes about 5–10 minutes. Your progress is saved on this device as you go.</p>
      <ListingWizard mode="create" {...options} user={{ name: user.name, phone: user.phone, phoneVerified: user.phoneVerified, email: user.email }} />
    </div>
  );
}
