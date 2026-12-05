"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ROLE_LABEL } from "@/lib/constants";
import { api, errorMessage } from "@/lib/client/api";
import { cn, normalizePhone } from "@/lib/format";
import { useToast } from "../providers";
import { Field, Spinner } from "../ui/misc";
import { OtpVerify } from "./otp-verify";

const safeNext = (n: string | null | undefined) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/dashboard");

function PasswordInput({ id, value, onChange, autoComplete }: { id: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={show ? "text" : "password"} className="input pr-11" value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} />
      <button type="button" className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-subtle hover:bg-s2" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
        {show ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  );
}

function GoogleButton({ next }: { next: string }) {
  return (
    <a href={`/api/auth/google?next=${encodeURIComponent(next)}`} className="btn btn-outline w-full">
      <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
        <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.7 2.3 2.4 6.6 2.4 12s4.3 9.7 9.6 9.7c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" />
      </svg>
      Continue with Google
    </a>
  );
}

export function LoginForm({ next, googleEnabled, error }: { next?: string; googleEnabled: boolean; error?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [mode, setMode] = useState<"password" | "otp">("password");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [otpTarget, setOtpTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(error ?? null);
  const dest = safeNext(next);

  const done = () => {
    toast("Welcome back!", "success");
    router.push(dest);
    router.refresh();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      await api("/api/auth/login", { body: { identifier: identifier.includes("@") ? identifier : (normalizePhone(identifier) ?? identifier), password } });
      done();
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const normalizedOtp = otpTarget.includes("@") ? otpTarget.trim().toLowerCase() : (normalizePhone(otpTarget) ?? "");

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 rounded-xl bg-s2 p-1" role="tablist">
        {(["password", "otp"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            className={cn("h-9 rounded-lg text-sm font-bold transition", mode === m ? "bg-s1 shadow-sm" : "text-muted")}
            onClick={() => {
              setMode(m);
              setErr(null);
            }}
          >
            {m === "password" ? "Password" : "One-time code"}
          </button>
        ))}
      </div>

      {mode === "password" ? (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Email or mobile number" htmlFor="li-id">
            <input id="li-id" className="input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" autoFocus />
          </Field>
          <Field label="Password" htmlFor="li-pw">
            <PasswordInput id="li-pw" value={password} onChange={setPassword} autoComplete="current-password" />
          </Field>
          <div className="flex justify-end">
            <Link href="/forgot-password" className="text-sm font-semibold text-accent hover:underline">
              Forgot password?
            </Link>
          </div>
          {err && (
            <p className="text-sm font-medium text-danger" role="alert">
              {err}
            </p>
          )}
          <button className="btn btn-primary w-full" disabled={busy || !identifier || !password}>
            {busy && <Spinner size={16} />} Log in
          </button>
        </form>
      ) : (
        <div className="space-y-4">
          <Field label="Mobile number or email" htmlFor="li-otp" hint="We'll send a 6-digit code">
            <input id="li-otp" className="input" value={otpTarget} onChange={(e) => setOtpTarget(e.target.value)} autoComplete="username" />
          </Field>
          <OtpVerify target={normalizedOtp} purpose="login" disabled={!normalizedOtp} label="Send code" onVerified={done} />
          {err && <p className="text-sm font-medium text-danger">{err}</p>}
        </div>
      )}

      {googleEnabled && (
        <>
          <div className="flex items-center gap-3 text-xs font-semibold text-subtle">
            <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
          </div>
          <GoogleButton next={dest} />
        </>
      )}
      <p className="text-center text-sm text-muted">
        New to Mana Vizag Properties?{" "}
        <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-accent hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}

const SELECTABLE_ROLES = ["buyer", "tenant", "owner", "agent"] as const;

export function RegisterForm({ next, googleEnabled, defaultRole }: { next?: string; googleEnabled: boolean; defaultRole?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roles, setRoles] = useState<string[]>(SELECTABLE_ROLES.includes(defaultRole as never) ? [defaultRole!] : ["buyer"]);
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const normalizedPhone = phone ? normalizePhone(phone) : null;
  const primary = normalizedPhone ?? (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email.trim().toLowerCase() : "");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (name.trim().length < 2) return setErr("Enter your full name.");
    if (phone && !normalizedPhone) return setErr("Enter a valid 10-digit mobile number.");
    if (!primary) return setErr("Enter a mobile number or email address.");
    if (password.length < 8) return setErr("Password must be at least 8 characters.");
    if (!roles.length) return setErr("Choose at least one role.");
    if (!token) return setErr(`Verify your ${normalizedPhone ? "mobile number" : "email"} with the code first.`);
    setBusy(true);
    try {
      await api("/api/auth/register", { body: { name: name.trim(), phone: normalizedPhone, email: email.trim() || null, password, roles, verificationToken: token } });
      toast("Your account is ready. Welcome!", "success");
      router.push(safeNext(next));
      router.refresh();
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Full name" htmlFor="rg-name" required>
        <input id="rg-name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" autoFocus />
      </Field>
      <fieldset>
        <legend className="field-label">I am a… (choose all that apply)</legend>
        <div className="flex flex-wrap gap-2">
          {SELECTABLE_ROLES.map((r) => (
            <button key={r} type="button" className="chip" aria-pressed={roles.includes(r)} onClick={() => setRoles((rs) => (rs.includes(r) ? rs.filter((x) => x !== r) : [...rs, r]))}>
              {ROLE_LABEL[r]}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Mobile number" htmlFor="rg-phone" hint="Recommended — used for OTP login">
          <div className="flex">
            <span className="grid place-items-center rounded-l-xl border border-r-0 border-line bg-s2 px-3 text-sm font-semibold text-muted">+91</span>
            <input
              id="rg-phone"
              className="input rounded-l-none"
              inputMode="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setToken(null);
              }}
              autoComplete="tel-national"
            />
          </div>
        </Field>
        <Field label="Email" htmlFor="rg-email" hint={normalizedPhone ? "Optional" : "Required if no mobile number"}>
          <input
            id="rg-email"
            type="email"
            className="input"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (!normalizedPhone) setToken(null);
            }}
            autoComplete="email"
          />
        </Field>
      </div>
      <Field label="Password" htmlFor="rg-pw" hint="At least 8 characters" required>
        <PasswordInput id="rg-pw" value={password} onChange={setPassword} autoComplete="new-password" />
      </Field>
      <div>
        <p className="field-label">Verify your {normalizedPhone ? "mobile number" : "email"}</p>
        <OtpVerify
          target={primary}
          purpose="register"
          disabled={!primary}
          verified={Boolean(token)}
          label={primary ? `Send code to ${primary}` : "Enter a mobile number or email first"}
          onVerified={(r) => setToken(r.verificationToken ?? null)}
        />
      </div>
      {err && (
        <p className="text-sm font-medium text-danger" role="alert">
          {err}
        </p>
      )}
      <button className="btn btn-primary w-full" disabled={busy}>
        {busy && <Spinner size={16} />} Create account
      </button>
      <p className="text-xs text-subtle">
        By creating an account you agree to our{" "}
        <Link href="/terms-and-conditions" className="underline">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy-policy" className="underline">
          Privacy Policy
        </Link>
        .
      </p>
      {googleEnabled && <GoogleButton next={safeNext(next)} />}
      <p className="text-center text-sm text-muted">
        Already registered?{" "}
        <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-accent hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const router = useRouter();
  const toast = useToast();
  const [target, setTarget] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const normalized = target.includes("@") ? target.trim().toLowerCase() : (normalizePhone(target) ?? "");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setErr("Password must be at least 8 characters.");
    setBusy(true);
    setErr(null);
    try {
      await api("/api/auth/reset-password", { body: { target: normalized, verificationToken: token, password } });
      toast("Password updated — you're logged in.", "success");
      router.push("/dashboard");
      router.refresh();
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <Field label="Registered mobile number or email" htmlFor="fp-target">
        <input
          id="fp-target"
          className="input"
          value={target}
          onChange={(e) => {
            setTarget(e.target.value);
            setToken(null);
          }}
          disabled={Boolean(token)}
        />
      </Field>
      <OtpVerify target={normalized} purpose="reset" disabled={!normalized} verified={Boolean(token)} label="Send reset code" onVerified={(r) => setToken(r.verificationToken ?? null)} />
      {token && (
        <form onSubmit={submit} className="animate-fade-up space-y-4">
          <Field label="New password" htmlFor="fp-pw" hint="At least 8 characters">
            <PasswordInput id="fp-pw" value={password} onChange={setPassword} autoComplete="new-password" />
          </Field>
          {err && <p className="text-sm font-medium text-danger">{err}</p>}
          <button className="btn btn-primary w-full" disabled={busy}>
            {busy && <Spinner size={16} />} Set new password
          </button>
        </form>
      )}
      <p className="text-center text-sm">
        <Link href="/login" className="font-semibold text-accent hover:underline">
          Back to login
        </Link>
      </p>
    </div>
  );
}
