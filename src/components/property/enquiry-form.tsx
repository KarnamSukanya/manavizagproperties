"use client";

import { MessageCircle, Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CONTACT_PREF_LABEL } from "@/lib/constants";
import { api, errorMessage } from "@/lib/client/api";
import { normalizePhone } from "@/lib/format";
import { OtpVerify } from "../auth/otp-verify";
import { useSession } from "../providers";
import { Field, Spinner } from "../ui/misc";
import { Modal } from "../ui/modal";

export function EnquiryForm({
  property,
  defaultPreference = "call",
  onDone,
}: {
  property: { id: string; title: string };
  defaultPreference?: keyof typeof CONTACT_PREF_LABEL;
  onDone?: () => void;
}) {
  const user = useSession();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone?.replace("+91", "") ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [message, setMessage] = useState(`Hi, I'm interested in "${property.title}". Please share more details.`);
  const [pref, setPref] = useState<keyof typeof CONTACT_PREF_LABEL>(defaultPreference);
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const normalized = normalizePhone(phone);
  const accountVerified = Boolean(user?.phoneVerified && normalized && user.phone === normalized);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError("Please enter your name.");
    if (!normalized) return setError("Enter a valid 10-digit mobile number.");
    if (pref === "email" && !email) return setError("Enter your email to be contacted by email.");
    if (!accountVerified && !token) return setError("Please verify your mobile number with the OTP.");
    setBusy(true);
    try {
      const res = await api<{ reference: string }>("/api/enquiries", {
        body: {
          propertyId: property.id,
          name: name.trim(),
          phone: normalized,
          email: email.trim() || null,
          message: message.trim(),
          contactPreference: pref,
          verificationToken: token,
        },
      });
      setDone(res.reference);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="py-4 text-center">
        <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-mint text-on">
          <Send size={24} />
        </div>
        <h3 className="text-lg font-bold">Enquiry sent to the owner</h3>
        <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted">
          They&apos;ll get in touch by {CONTACT_PREF_LABEL[pref].toLowerCase()}. Your reference is <b className="font-mono text-fg">{done}</b>.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Link href={user ? "/dashboard/enquiries" : `/track?ref=${done}`} className="btn btn-primary">
            Track enquiry
          </Link>
          {onDone && (
            <button className="btn btn-outline" onClick={onDone}>
              Close
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name" htmlFor="eq-name" required>
          <input id="eq-name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </Field>
        <Field label="Mobile number" htmlFor="eq-phone" required>
          <div className="flex">
            <span className="grid place-items-center rounded-l-xl border border-r-0 border-line bg-s2 px-3 text-sm font-semibold text-muted">+91</span>
            <input
              id="eq-phone"
              className="input rounded-l-none"
              inputMode="tel"
              autoComplete="tel-national"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setToken(null);
              }}
            />
          </div>
        </Field>
      </div>
      <Field label="Email" htmlFor="eq-email">
        <input id="eq-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </Field>
      <Field label="Message" htmlFor="eq-msg">
        <textarea id="eq-msg" className="input" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1500} />
      </Field>
      <fieldset>
        <legend className="field-label">Preferred contact</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(CONTACT_PREF_LABEL) as (keyof typeof CONTACT_PREF_LABEL)[]).map((k) => (
            <button key={k} type="button" className="chip" aria-pressed={pref === k} onClick={() => setPref(k)}>
              {k === "whatsapp" && <MessageCircle size={14} />}
              {CONTACT_PREF_LABEL[k]}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <p className="field-label">Mobile verification</p>
        <OtpVerify
          target={normalized ?? ""}
          purpose="verify_contact"
          disabled={!normalized}
          verified={accountVerified || Boolean(token)}
          label={normalized ? `Send OTP to +91 ${normalized.slice(3)}` : "Enter your mobile number to verify"}
          onVerified={(r) => setToken(r.verificationToken ?? null)}
        />
      </div>
      {error && (
        <p className="text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-primary w-full" disabled={busy}>
        {busy && <Spinner size={16} />} Send enquiry
      </button>
      <p className="text-xs text-subtle">Your details are shared only with this listing&apos;s owner or agent. An enquiry is not an offer or agreement.</p>
    </form>
  );
}

export function EnquiryModal({
  property,
  open,
  onClose,
  preference,
}: {
  property: { id: string; title: string };
  open: boolean;
  onClose: () => void;
  preference?: keyof typeof CONTACT_PREF_LABEL;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Contact owner / agent" description={property.title}>
      <EnquiryForm property={property} defaultPreference={preference} onDone={onClose} />
    </Modal>
  );
}
