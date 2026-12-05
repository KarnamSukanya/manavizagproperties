"use client";

import { CircleCheck, FlaskConical } from "lucide-react";
import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/client/api";
import { Spinner } from "../ui/misc";

export type OtpPurpose = "register" | "login" | "reset" | "verify_contact" | "change_contact";

interface VerifyResponse {
  verificationToken?: string;
  target?: string;
}

/**
 * Two-step OTP: send a code to `target` (mobile or email), then verify it.
 * When the server has no SMS/email provider configured *and* runs in development, the code is
 * returned and shown in a clearly labelled development notice instead of being sent.
 */
export function OtpVerify({
  target,
  purpose,
  onVerified,
  disabled,
  label = "Verify with OTP",
  verified,
  extraVerifyBody,
}: {
  target: string;
  purpose: OtpPurpose;
  onVerified: (data: VerifyResponse & Record<string, unknown>) => void;
  disabled?: boolean;
  label?: string;
  verified?: boolean;
  extraVerifyBody?: Record<string, unknown>;
}) {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [busy, setBusy] = useState<"send" | "verify" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (!cooldown) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  // Changing the number/email invalidates a code that was already sent
  useEffect(() => {
    if (sentTo && sentTo !== target) {
      setSentTo(null);
      setCode("");
      setDevCode(null);
    }
  }, [target, sentTo]);

  if (verified) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-mint/30 px-3 py-2.5 text-sm font-semibold text-fg">
        <CircleCheck size={17} className="text-accent" /> Verified
      </p>
    );
  }

  const send = async () => {
    setBusy("send");
    setError(null);
    try {
      const res = await api<{ channel: string; devCode?: string }>("/api/otp/request", { body: { target, purpose } });
      setSentTo(target);
      setDevCode(res.devCode ?? null);
      setCooldown(30);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const verify = async () => {
    setBusy("verify");
    setError(null);
    try {
      const res = await api<VerifyResponse & Record<string, unknown>>("/api/otp/verify", { body: { target, purpose, code, ...extraVerifyBody } });
      onVerified(res);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const isEmail = target.includes("@");

  return (
    <div className="space-y-3">
      {!sentTo ? (
        <button type="button" className="btn btn-outline w-full" onClick={send} disabled={disabled || busy !== null || !target}>
          {busy === "send" && <Spinner size={16} />} {label}
        </button>
      ) : (
        <>
          <p className="text-sm text-muted">
            Enter the 6-digit code sent to <b className="text-fg">{target}</b>.
          </p>
          {devCode && (
            <div className="flex items-start gap-2.5 rounded-xl border border-dashed border-warning bg-warning/15 p-3 text-sm">
              <FlaskConical size={17} className="mt-0.5 shrink-0 text-warn" />
              <div className="flex-1">
                <p className="font-semibold">Development mode — {isEmail ? "email" : "SMS"} provider not configured</p>
                <p className="text-muted">
                  No message was sent. Your code is <b className="font-mono text-fg">{devCode}</b>.
                </p>
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setCode(devCode)}>
                Fill in
              </button>
            </div>
          )}
          <div className="flex gap-2">
            <input
              className="input flex-1 text-center font-mono text-lg tracking-[0.5em]"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="••••••"
              aria-label="One-time code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              onKeyDown={(e) => {
                if (e.key === "Enter" && code.length === 6) {
                  e.preventDefault();
                  void verify();
                }
              }}
            />
            <button type="button" className="btn btn-primary" onClick={verify} disabled={code.length !== 6 || busy !== null}>
              {busy === "verify" && <Spinner size={16} />} Verify
            </button>
          </div>
          <button type="button" className="text-sm font-semibold text-accent disabled:text-subtle" onClick={send} disabled={cooldown > 0 || busy !== null}>
            {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
          </button>
        </>
      )}
      {error && (
        <p className="text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
