import { eq } from "drizzle-orm";
import { z } from "zod";
import { randomReference } from "@/lib/auth/crypto";
import { getCurrentUser } from "@/lib/auth/session";
import { CONTACT_PREF_LABEL } from "@/lib/constants";
import { db, t } from "@/lib/db";
import { normalizePhone } from "@/lib/format";
import { notifyContact, notifyUser } from "@/lib/notify";
import { badRequest, handler, json, notFound, readJson } from "@/lib/server/api";
import { assertPhoneVerified } from "@/lib/server/contact";
import { rateLimit } from "@/lib/server/rate-limit";

const body = z.object({
  propertyId: z.uuid(),
  name: z.string().trim().min(2, "Enter your name").max(120),
  phone: z.string().max(20),
  email: z.email().max(255).nullable().optional().or(z.literal("")),
  message: z.string().trim().max(1500).default(""),
  contactPreference: z.enum(["call", "whatsapp", "email"]).default("call"),
  verificationToken: z.string().max(1000).nullable().optional(),
});

export const POST = handler(async (req: Request) => {
  const user = await getCurrentUser();
  const d = await readJson(req, body);
  const phone = normalizePhone(d.phone);
  if (!phone) throw badRequest("Enter a valid 10-digit mobile number.");
  if (d.contactPreference === "email" && !d.email) throw badRequest("Enter your email to be contacted by email.");
  assertPhoneVerified(user, phone, d.verificationToken);
  rateLimit(`enquiry:${phone}`, 10, 24 * 3600_000);

  const [p] = await db
    .select({ id: t.properties.id, title: t.properties.title, ownerId: t.properties.ownerId, status: t.properties.status })
    .from(t.properties)
    .where(eq(t.properties.id, d.propertyId))
    .limit(1);
  if (!p || p.status !== "approved") throw notFound("This property is no longer available.");
  if (user?.id === p.ownerId) throw badRequest("This is your own listing.");

  const reference = randomReference("ENQ");
  await db.insert(t.enquiries).values({
    reference,
    propertyId: p.id,
    ownerId: p.ownerId,
    userId: user?.id ?? null,
    name: d.name,
    phone,
    email: d.email || null,
    message: d.message || null,
    contactPreference: d.contactPreference,
    phoneVerified: true,
  });

  await notifyUser(p.ownerId, {
    type: "enquiry_received",
    title: "New enquiry",
    body: `${d.name} enquired about "${p.title}" and prefers ${CONTACT_PREF_LABEL[d.contactPreference].toLowerCase()}.`,
    link: "/dashboard/enquiries?tab=received",
  });
  const ack = {
    type: "enquiry_submitted" as const,
    title: "Enquiry sent",
    body: `Your enquiry about "${p.title}" was sent to the owner/agent (ref ${reference}).`,
    link: user ? "/dashboard/enquiries" : `/track?ref=${reference}`,
    channels: ["email" as const],
  };
  if (user) await notifyUser(user.id, ack);
  else await notifyContact({ email: d.email }, ack);
  return json({ reference }, 201);
});
