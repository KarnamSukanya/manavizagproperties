import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ListingWizard } from "@/components/listing/listing-wizard";
import { getCurrentUser, isAdmin } from "@/lib/auth/session";
import { LISTING_STATUS_LABEL } from "@/lib/constants";
import { db, t } from "@/lib/db";
import { wizardDataFor, wizardOptions } from "@/lib/data/listing-form";

export const metadata = { title: "Edit listing", robots: { index: false } };

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/dashboard/listings/${id}/edit`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [p] = await db.select().from(t.properties).where(eq(t.properties.id, id)).limit(1);
  if (!p || (p.ownerId !== user.id && !isAdmin(user))) notFound();
  const [initial, options] = await Promise.all([wizardDataFor(p), wizardOptions()]);
  const adminEditing = isAdmin(user) && p.ownerId !== user.id;

  return (
    <div>
      <div className="mb-6">
        <Link href={adminEditing ? `/admin/properties/${p.id}` : "/dashboard/listings"} className="text-sm font-semibold text-accent hover:underline">
          ← Back
        </Link>
        <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">Edit {p.listingCode}</h1>
        <p className="mt-1 text-sm text-muted">
          Status: <b>{LISTING_STATUS_LABEL[p.status]}</b>
          {adminEditing && " · You are editing as an administrator"}
          {p.rejectionReason && p.status === "rejected" && <span className="block text-danger">Reviewer note: {p.rejectionReason}</span>}
        </p>
      </div>
      <ListingWizard
        mode="edit"
        propertyId={p.id}
        status={p.status}
        initial={initial}
        {...options}
        user={{ name: user.name, phone: user.phone, phoneVerified: user.phoneVerified, email: user.email }}
        adminEditing={adminEditing}
      />
    </div>
  );
}
