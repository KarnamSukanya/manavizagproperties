"use client";

import { Send } from "lucide-react";
import { useState } from "react";
import { api, errorMessage } from "@/lib/client/api";
import { useSession } from "../providers";
import { Field, Spinner } from "../ui/misc";

export function ContactForm() {
  const user = useSession();
  const [f, setF] = useState({ name: user?.name ?? "", email: user?.email ?? "", phone: user?.phone ?? "", subject: "", message: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  if (sent)
    return (
      <div className="card p-8 text-center">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-mint text-on">
          <Send size={24} />
        </div>
        <h2 className="mt-4 text-xl font-bold">Message received</h2>
        <p className="mt-1 text-muted">Thanks for writing to us. Our team will reply by email.</p>
      </div>
    );

  return (
    <form
      className="card space-y-4 p-6"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          await api("/api/contact", { body: f });
          setSent(true);
        } catch (err) {
          setError(errorMessage(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="c-name" required>
          <input id="c-name" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" />
        </Field>
        <Field label="Email" htmlFor="c-email" required>
          <input id="c-email" type="email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" />
        </Field>
        <Field label="Mobile (optional)" htmlFor="c-phone">
          <input id="c-phone" className="input" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" />
        </Field>
        <Field label="Subject" htmlFor="c-subject">
          <input id="c-subject" className="input" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} />
        </Field>
      </div>
      <Field label="Message" htmlFor="c-msg" required>
        <textarea id="c-msg" className="input" rows={6} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
      </Field>
      {error && (
        <p className="text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      )}
      <button className="btn btn-primary" disabled={busy}>
        {busy && <Spinner size={16} />} Send message
      </button>
    </form>
  );
}
