"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ROLE_LABEL } from "@/lib/constants";
import { api, errorMessage } from "@/lib/client/api";
import { normalizePhone } from "@/lib/format";
import { OtpVerify } from "../auth/otp-verify";
import { useToast } from "../providers";
import { Field, Spinner } from "../ui/misc";

interface Props {
  user: { name: string; email: string | null; phone: string | null; emailVerified: boolean; phoneVerified: boolean; hasPassword: boolean; roles: string[] };
  prefs: { inAppEnabled: boolean; emailEnabled: boolean; smsEnabled: boolean; whatsappEnabled: boolean };
  channels: { email: boolean; sms: boolean; whatsapp: boolean };
}

function Section({ title, description, children, id }: { title: string; description?: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="card scroll-mt-24 p-5 sm:p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function SettingsForms({ user, prefs, channels }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [roles, setRoles] = useState(user.roles.filter((r) => r !== "admin"));
  const [p, setP] = useState(prefs);
  const [pw, setPw] = useState({ current: "", next: "" });
  const [busy, setBusy] = useState<string | null>(null);
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");

  const save = async (key: string, body: Record<string, unknown>, msg: string) => {
    setBusy(key);
    try {
      await api("/api/account", { method: "PATCH", body });
      toast(msg, "success");
      router.refresh();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(null);
    }
  };

  const phoneTarget = normalizePhone(newPhone) ?? "";
  const emailTarget = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail) ? newEmail.trim().toLowerCase() : "";

  return (
    <div className="space-y-6">
      <Section title="Profile">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Field label="Full name" htmlFor="st-name" className="flex-1">
            <input id="st-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <button className="btn btn-primary" disabled={busy === "name" || name.trim().length < 2} onClick={() => save("name", { name: name.trim() }, "Name updated.")}>
            {busy === "name" && <Spinner size={16} />} Save
          </button>
        </div>
        <div className="mt-5">
          <p className="field-label">I use Mana Vizag Properties as a…</p>
          <div className="flex flex-wrap gap-2">
            {(["buyer", "tenant", "owner", "agent"] as const).map((r) => (
              <button key={r} type="button" className="chip" aria-pressed={roles.includes(r)} onClick={() => setRoles((rs) => (rs.includes(r) ? rs.filter((x) => x !== r) : [...rs, r]))}>
                {ROLE_LABEL[r]}
              </button>
            ))}
          </div>
          <button className="btn btn-outline btn-sm mt-3" disabled={busy === "roles" || !roles.length} onClick={() => save("roles", { roles }, "Roles updated.")}>
            Update roles
          </button>
        </div>
      </Section>

      <Section title="Contact details" description="Changing your mobile number or email requires a one-time code sent to the new contact.">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            <p className="text-sm">
              Mobile: <b>{user.phone ?? "not added"}</b> {user.phone && (user.phoneVerified ? <span className="text-xs font-semibold text-accent">verified</span> : <span className="text-xs font-semibold text-warn">not verified</span>)}
            </p>
            {user.phone && !user.phoneVerified && (
              <OtpVerify target={user.phone} purpose="verify_contact" label="Verify this number" onVerified={() => { toast("Mobile number verified.", "success"); router.refresh(); }} />
            )}
            <Field label={user.phone ? "New mobile number" : "Add a mobile number"} htmlFor="st-phone">
              <input id="st-phone" className="input" inputMode="tel" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="98xxxxxxxx" />
            </Field>
            {phoneTarget && phoneTarget !== user.phone && (
              <OtpVerify target={phoneTarget} purpose="change_contact" label="Send code to new number" onVerified={() => { toast("Mobile number updated.", "success"); setNewPhone(""); router.refresh(); }} />
            )}
          </div>
          <div className="space-y-3">
            <p className="text-sm">
              Email: <b>{user.email ?? "not added"}</b> {user.email && (user.emailVerified ? <span className="text-xs font-semibold text-accent">verified</span> : <span className="text-xs font-semibold text-warn">not verified</span>)}
            </p>
            <Field label={user.email ? "New email" : "Add an email"} htmlFor="st-email">
              <input id="st-email" type="email" className="input" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
            </Field>
            {emailTarget && emailTarget !== user.email && (
              <OtpVerify target={emailTarget} purpose="change_contact" label="Send code to new email" onVerified={() => { toast("Email updated.", "success"); setNewEmail(""); router.refresh(); }} />
            )}
          </div>
        </div>
      </Section>

      <Section title={user.hasPassword ? "Change password" : "Set a password"} description={user.hasPassword ? undefined : "You signed up with Google or OTP. Add a password to also log in with it."}>
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          {user.hasPassword && (
            <Field label="Current password" htmlFor="st-cur">
              <input id="st-cur" type="password" className="input" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" />
            </Field>
          )}
          <Field label="New password" htmlFor="st-new" hint="At least 8 characters">
            <input id="st-new" type="password" className="input" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" />
          </Field>
          <button
            className="btn btn-primary"
            disabled={busy === "pw" || pw.next.length < 8}
            onClick={async () => {
              await save("pw", { currentPassword: pw.current, newPassword: pw.next }, "Password updated.");
              setPw({ current: "", next: "" });
            }}
          >
            Update password
          </button>
        </div>
      </Section>

      <Section id="notifications" title="Notification preferences" description="Choose how we tell you about enquiries, visit requests and listing updates.">
        <div className="space-y-1">
          {(
            [
              ["inAppEnabled", "In-app notifications", "Shown in your dashboard", true],
              ["emailEnabled", "Email", user.email ? `Sent to ${user.email}` : "Add an email above", channels.email],
              ["smsEnabled", "SMS", user.phone ? `Sent to ${user.phone}` : "Add a mobile number above", channels.sms],
              ["whatsappEnabled", "WhatsApp", user.phone ? `Sent to ${user.phone}` : "Add a mobile number above", channels.whatsapp],
            ] as const
          ).map(([key, label, hint, available]) => (
            <label key={key} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl px-1 py-2.5">
              <span>
                <span className="text-sm font-semibold">{label}</span>
                <span className="block text-xs text-subtle">
                  {hint}
                  {!available && " · not yet enabled on this server"}
                </span>
              </span>
              <input type="checkbox" className="peer sr-only" checked={p[key]} onChange={(e) => setP({ ...p, [key]: e.target.checked })} />
              <span className="relative h-6 w-11 shrink-0 rounded-full bg-s3 transition after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-accent peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-accent" />
            </label>
          ))}
        </div>
        <button className="btn btn-primary mt-4" disabled={busy === "prefs"} onClick={() => save("prefs", { preferences: p }, "Preferences saved.")}>
          Save preferences
        </button>
      </Section>
    </div>
  );
}
