import { eq, sql } from "drizzle-orm";
import { databaseUrl, isServerless, type DatabaseHandle } from "../src/lib/db/client";
import * as t from "../src/lib/db/schema";
import { hashPassword } from "../src/lib/auth/password";
import { AREA_TO_SQFT } from "../src/lib/constants";
import { slugify } from "../src/lib/format";
import { AMENITIES, CATEGORIES, LOCALITIES, SAMPLE_LISTINGS, SAMPLE_USERS } from "./seed-data";
import { openDatabase, run, runMigrations } from "./_shared";

/** Deterministic pseudo-random so sample coordinates are stable between seeds. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const imageKind = (name: string) =>
  /^(living|kitchen|bedroom|office)/.test(name) ? ("interior" as const) : ("exterior" as const);

export async function seed(h: DatabaseHandle): Promise<void> {
  // Validate before writing anything. Any hosted / deployed database is treated as public: the example
  // password published in the README is refused and sample accounts get no password (they can't log in).
  const publicDeploy = Boolean(databaseUrl()) || isServerless || process.env.NODE_ENV === "production";
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@manavizag.local").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || (publicDeploy ? "" : "Admin@12345");
  if (publicDeploy && (adminPassword.length < 10 || adminPassword === "Admin@12345"))
    throw new Error(
      "Set SEED_ADMIN_PASSWORD (at least 10 characters, not the example password) in the environment before seeding a deployed database.",
    );

  // One transaction: a failure part-way leaves the database empty, so the next run can simply retry.
  await h.db.transaction(async (db) => {
    // Reference data
    const locRows = await db
      .insert(t.localities)
      .values(
        LOCALITIES.map(([name, slug, lat, lng, pin, zone, popular, description], i) => ({
          name,
          slug,
          lat,
          lng,
          pinCode: pin,
          zone,
          isPopular: popular,
          description,
          sortOrder: i,
        })),
      )
      .returning({ id: t.localities.id, slug: t.localities.slug, name: t.localities.name, lat: t.localities.lat, lng: t.localities.lng, pin: t.localities.pinCode, description: t.localities.description });
    const locBySlug = new Map(locRows.map((l) => [l.slug, l]));

    const catRows = await db
      .insert(t.propertyCategories)
      .values(
        CATEGORIES.map(([slug, name, pluralName, group, hasBedrooms, imageUrl], i) => ({
          slug,
          name,
          pluralName,
          group,
          hasBedrooms,
          imageUrl,
          sortOrder: i,
        })),
      )
      .returning({ id: t.propertyCategories.id, slug: t.propertyCategories.slug, name: t.propertyCategories.name });
    const catBySlug = new Map(catRows.map((c) => [c.slug, c]));

    const amenityRows = await db
      .insert(t.amenities)
      .values(AMENITIES.map(([slug, name], i) => ({ slug, name, sortOrder: i })))
      .returning({ id: t.amenities.id, slug: t.amenities.slug, name: t.amenities.name });
    const amenityBySlug = new Map(amenityRows.map((a) => [a.slug, a]));

    const [admin] = await db
      .insert(t.users)
      .values({ name: "Administrator", email: adminEmail, passwordHash: await hashPassword(adminPassword), emailVerifiedAt: new Date() })
      .returning({ id: t.users.id });
    await db.insert(t.userRoles).values({ userId: admin.id, role: "admin" });

    // Sample accounts (non-routable .local emails, no phone numbers → no real person is ever contacted)
    const sampleUserIds: Record<keyof typeof SAMPLE_USERS, string> = { owner: "", agent: "", builder: "", buyer: "" };
    for (const [key, u] of Object.entries(SAMPLE_USERS) as [keyof typeof SAMPLE_USERS, (typeof SAMPLE_USERS)[keyof typeof SAMPLE_USERS]][]) {
      const [row] = await db
        .insert(t.users)
        .values({ name: u.name, email: u.email, passwordHash: publicDeploy ? null : await hashPassword(u.password), emailVerifiedAt: new Date() })
        .returning({ id: t.users.id });
      sampleUserIds[key] = row.id;
      await db.insert(t.userRoles).values(u.roles.map((role) => ({ userId: row.id, role })));
    }

    // Sample listings
    const rand = rng(20261204);
    const now = Date.now();
    let i = 0;
    for (const s of SAMPLE_LISTINGS) {
      const loc = locBySlug.get(s.locality);
      const cat = catBySlug.get(s.category);
      if (!loc || !cat) throw new Error(`Bad sample listing reference: ${s.title}`);
      const status = s.status ?? "approved";
      const listedAt = new Date(now - (i * 13 + 2) * 3600_000);
      const plotSqft = s.plot ? Math.round(s.plot[0] * AREA_TO_SQFT[s.plot[1]]) : null;
      const pricePerSqft =
        s.purpose === "sale" ? (s.builtUp ? Math.round(s.price / s.builtUp) : plotSqft ? Math.round(s.price / plotSqft) : null) : null;
      const ownerKey = s.owner;
      const ownerName = SAMPLE_USERS[ownerKey].name;
      const title = s.title;
      const slug = slugify(title.toLowerCase().includes(loc.name.toLowerCase()) ? title : `${title} in ${loc.name}`);
      const description = [
        `${s.highlight}`,
        `${loc.name}: ${loc.description}`,
        "Sample listing — this property was created as demonstration data for testing Mana Vizag Properties. It is not a real offer, and its photos are stock images.",
      ].join("\n\n");

      const [p] = await db
        .insert(t.properties)
        .values({
          listingCode: `MV${100101 + i}`,
          slug,
          title,
          description,
          purpose: s.purpose,
          saleType: s.purpose === "sale" && !/plot$|^agricultural/.test(s.category) ? (s.saleType ?? "resale") : null,
          categoryId: cat.id,
          ownerId: sampleUserIds[ownerKey],
          listedBy: ownerKey,
          status,
          isFeatured: Boolean(s.featured),
          isVerified: false,
          isSample: true,
          price: s.price,
          pricePerSqft,
          priceNegotiable: Boolean(s.negotiable),
          securityDeposit: s.deposit ?? null,
          maintenanceCharges: s.maintenance ?? null,
          leaseDurationMonths: s.leaseMonths ?? null,
          advanceAmount: s.advance ?? null,
          availableFrom: s.availableFrom ?? null,
          propertyUsage: s.usage ?? null,
          bhk: s.bhk ?? null,
          bedrooms: s.bhk ?? null,
          bathrooms: s.baths ?? null,
          balconies: s.balconies ?? null,
          builtUpArea: s.builtUp ?? null,
          carpetArea: s.carpet ?? null,
          plotArea: s.plot?.[0] ?? null,
          plotAreaUnit: s.plot?.[1] ?? null,
          plotAreaSqft: plotSqft,
          floorNumber: s.floor ?? null,
          totalFloors: s.totalFloors ?? null,
          furnishing: s.furnishing ?? null,
          possessionStatus: s.possession ?? null,
          possessionDate: s.possessionDate ?? null,
          ageYears: s.age ?? null,
          facing: s.facing ?? null,
          parking: s.parking ?? null,
          parkingCount: s.parkingCount ?? null,
          gatedCommunity: Boolean(s.gated),
          addressLine: null,
          localityId: loc.id,
          pinCode: loc.pin,
          lat: Number((loc.lat + (rand() - 0.5) * 0.012).toFixed(6)),
          lng: Number((loc.lng + (rand() - 0.5) * 0.012).toFixed(6)),
          showExactAddress: false,
          contactName: ownerName,
          contactPhone: "+910000000000",
          contactEmail: null,
          contactPhoneVerified: false,
          showPhone: false,
          submittedAt: status === "draft" ? null : listedAt,
          approvedAt: status === "approved" || status === "sold" ? listedAt : null,
          approvedById: status === "approved" || status === "sold" ? admin.id : null,
          closedAt: status === "sold" ? new Date(now - 86400_000) : null,
          createdAt: new Date(listedAt.getTime() - 86400_000),
          updatedAt: listedAt,
        })
        .returning({ id: t.properties.id });

      await db.insert(t.propertyImages).values(
        s.images.map((name, idx) => ({
          propertyId: p.id,
          url: `/images/sample/${name}.jpg`,
          kind: imageKind(name),
          sortOrder: idx,
        })),
      );
      const amenityIds = [...new Set(s.amenities)].map((a) => amenityBySlug.get(a)?.id).filter((x): x is string => Boolean(x));
      if (amenityIds.length) await db.insert(t.propertyAmenities).values(amenityIds.map((amenityId) => ({ propertyId: p.id, amenityId })));

      if (status !== "draft")
        await db.insert(t.listingApprovals).values({ propertyId: p.id, actorId: sampleUserIds[ownerKey], action: "submitted", createdAt: listedAt });
      if (status === "approved" || status === "sold")
        await db.insert(t.listingApprovals).values({ propertyId: p.id, actorId: admin.id, action: "approved", note: "Sample data", createdAt: listedAt });
      i++;
    }

    console.log(`[seed] ${locRows.length} localities, ${catRows.length} categories, ${amenityRows.length} amenities, ${i} sample listings`);
  });
  console.log(`[seed] admin login: ${adminEmail} / ${process.env.SEED_ADMIN_PASSWORD ? "(SEED_ADMIN_PASSWORD)" : adminPassword}`);
  console.log(
    publicDeploy
      ? "[seed] sample accounts created without passwords (login disabled on deployed databases)"
      : "[seed] sample logins: owner@ / agent@ / builder@ / buyer@sample.manavizag.local (passwords in README)",
  );
}

async function reset(h: DatabaseHandle) {
  await h.db.execute(
    sql.raw(
      "TRUNCATE users, localities, property_categories, amenities, otp_codes, contact_messages, search_logs, notification_deliveries RESTART IDENTITY CASCADE",
    ),
  );
}

// CLI: `npm run db:seed` (seed if empty) or `npm run db:reset` (wipe everything, then seed)
if (require.main === module) {
  run(async () => {
    const h = openDatabase();
    await runMigrations(h);
    if (process.argv.includes("--reset")) {
      console.log("[seed] wiping all data…");
      await reset(h);
    } else {
      const [row] = await h.db.select({ id: t.users.id }).from(t.users).where(eq(t.users.status, "active")).limit(1);
      if (row) {
        console.log("[seed] database already has data — use `npm run db:reset` to wipe and reseed.");
        await h.close();
        return;
      }
    }
    await seed(h);
    await h.close();
  });
}
