import { eq } from "drizzle-orm";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { REPORT_REASON_LABEL } from "@/lib/constants";
import { db, t } from "@/lib/db";
import { notifyAdmins } from "@/lib/notify";
import { clientIp, handler, json, notFound, readJson } from "@/lib/server/api";
import { rateLimit } from "@/lib/server/rate-limit";

const body = z.object({
  reason: z.enum(["fraud", "duplicate", "incorrect_info", "unavailable", "other"]),
  details: z.string().trim().max(2000).nullable().optional(),
  contactEmail: z.email().max(255).nullable().optional().or(z.literal("")),
});

/** Anyone can report a suspicious, duplicate or incorrect listing. */
export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const user = await getCurrentUser();
  rateLimit(`report:${user?.id ?? clientIp(req)}`, 5, 3600_000);
  const data = await readJson(req, body);
  const [p] = await db.select({ title: t.properties.title, code: t.properties.listingCode }).from(t.properties).where(eq(t.properties.id, id)).limit(1);
  if (!p) throw notFound("Listing not found.");
  await db.insert(t.listingReports).values({
    propertyId: id,
    userId: user?.id ?? null,
    reason: data.reason,
    details: data.details || null,
    contactEmail: data.contactEmail || user?.email || null,
  });
  await notifyAdmins({
    type: "report_received",
    title: "Listing reported",
    body: `${p.code} "${p.title}" was reported: ${REPORT_REASON_LABEL[data.reason]}.`,
    link: "/admin/reports",
  });
  return json({ ok: true }, 201);
});
