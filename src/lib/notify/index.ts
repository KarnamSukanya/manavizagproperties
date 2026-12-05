import "server-only";
import { eq } from "drizzle-orm";
import { db, t } from "@/lib/db";
import { maskEmail, maskPhone } from "@/lib/format";
import { emailLayout, escapeHtml, sendEmail, sendSms, sendWhatsApp, type SendResult } from "./providers";

export type NotificationType =
  | "enquiry_received"
  | "enquiry_submitted"
  | "enquiry_updated"
  | "enquiry_assigned"
  | "visit_requested"
  | "visit_acknowledged"
  | "visit_confirmed"
  | "visit_rescheduled"
  | "visit_cancelled"
  | "visit_completed"
  | "listing_submitted"
  | "listing_approved"
  | "listing_rejected"
  | "listing_updated"
  | "report_received"
  | "contact_message"
  | "account";

export interface NotificationInput {
  type: NotificationType;
  title: string;
  body: string;
  link?: string;
  /** External channels to attempt (subject to the user's preferences). Default: all. */
  channels?: Array<"email" | "sms" | "whatsapp">;
}

async function logDelivery(userId: string | null, channel: "email" | "sms" | "whatsapp", recipient: string, subject: string, r: SendResult) {
  try {
    await db.insert(t.notificationDeliveries).values({
      userId,
      channel,
      recipient: channel === "email" ? maskEmail(recipient) : maskPhone(recipient),
      subject: subject.slice(0, 200),
      status: r.status,
      provider: r.provider ?? null,
      error: r.error ?? null,
    });
  } catch (e) {
    console.error("[notify] failed to log delivery", e);
  }
}

async function deliverExternal(
  userId: string | null,
  to: { email?: string | null; phone?: string | null },
  n: NotificationInput,
  allowed: { email: boolean; sms: boolean; whatsapp: boolean },
) {
  const channels = n.channels ?? ["email", "sms", "whatsapp"];
  const smsText = `${n.title}. ${n.body}`.slice(0, 300);
  const jobs: Promise<void>[] = [];
  if (channels.includes("email") && allowed.email && to.email)
    jobs.push(sendEmail(to.email, n.title, emailLayout(n.title, `<p>${escapeHtml(n.body)}</p>`, n.link)).then((r) => logDelivery(userId, "email", to.email!, n.title, r)));
  if (channels.includes("sms") && allowed.sms && to.phone)
    jobs.push(sendSms(to.phone, smsText).then((r) => logDelivery(userId, "sms", to.phone!, n.title, r)));
  if (channels.includes("whatsapp") && allowed.whatsapp && to.phone)
    jobs.push(sendWhatsApp(to.phone, smsText).then((r) => logDelivery(userId, "whatsapp", to.phone!, n.title, r)));
  await Promise.allSettled(jobs);
}

/** In-app notification + email/SMS/WhatsApp according to the user's preferences. Never throws. */
export async function notifyUser(userId: string, n: NotificationInput): Promise<void> {
  try {
    const [user] = await db
      .select({ email: t.users.email, phone: t.users.phone })
      .from(t.users)
      .where(eq(t.users.id, userId))
      .limit(1);
    if (!user) return;
    const [prefs] = await db.select().from(t.notificationPreferences).where(eq(t.notificationPreferences.userId, userId)).limit(1);
    const p = prefs ?? { inAppEnabled: true, emailEnabled: true, smsEnabled: true, whatsappEnabled: false };
    if (p.inAppEnabled)
      await db.insert(t.notifications).values({ userId, type: n.type, title: n.title.slice(0, 200), body: n.body, link: n.link ?? null });
    await deliverExternal(userId, user, n, { email: p.emailEnabled, sms: p.smsEnabled, whatsapp: p.whatsappEnabled });
  } catch (e) {
    console.error("[notify] notifyUser failed", e);
  }
}

/** Guests (no account): email/SMS only. */
export async function notifyContact(to: { email?: string | null; phone?: string | null }, n: NotificationInput): Promise<void> {
  try {
    await deliverExternal(null, to, n, { email: true, sms: true, whatsapp: false });
  } catch (e) {
    console.error("[notify] notifyContact failed", e);
  }
}

export async function notifyAdmins(n: NotificationInput): Promise<void> {
  try {
    const admins = await db.select({ userId: t.userRoles.userId }).from(t.userRoles).where(eq(t.userRoles.role, "admin"));
    await Promise.allSettled(admins.map((a) => notifyUser(a.userId, { ...n, channels: n.channels ?? ["email"] })));
  } catch (e) {
    console.error("[notify] notifyAdmins failed", e);
  }
}
