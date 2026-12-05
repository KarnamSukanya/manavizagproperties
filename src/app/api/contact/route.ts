import { z } from "zod";
import { db, t } from "@/lib/db";
import { normalizePhone } from "@/lib/format";
import { notifyAdmins } from "@/lib/notify";
import { clientIp, handler, json, readJson } from "@/lib/server/api";
import { rateLimit } from "@/lib/server/rate-limit";

const body = z.object({
  name: z.string().trim().min(2, "Enter your name").max(120),
  email: z.email("Enter a valid email").max(255),
  phone: z.string().max(20).nullable().optional(),
  subject: z.string().trim().max(200).nullable().optional(),
  message: z.string().trim().min(10, "Please write a little more").max(4000),
});

export const POST = handler(async (req: Request) => {
  rateLimit(`contact:${clientIp(req)}`, 5, 3600_000);
  const d = await readJson(req, body);
  await db.insert(t.contactMessages).values({
    name: d.name,
    email: d.email.toLowerCase(),
    phone: d.phone ? normalizePhone(d.phone) : null,
    subject: d.subject || null,
    message: d.message,
  });
  await notifyAdmins({ type: "contact_message", title: "New contact message", body: `${d.name}: ${d.subject || d.message.slice(0, 80)}`, link: "/admin/messages" });
  return json({ ok: true }, 201);
});
