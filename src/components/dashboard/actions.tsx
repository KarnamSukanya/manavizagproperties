"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ENQUIRY_STATUS_LABEL, VISIT_BOOKING_DAYS_AHEAD, slotLabel } from "@/lib/constants";
import { api, errorMessage } from "@/lib/client/api";
import { cn } from "@/lib/format";
import { useToast } from "../providers";
import { Field, Spinner } from "../ui/misc";
import { Modal } from "../ui/modal";

/** Button that calls an API endpoint, optionally confirms first, then refreshes the page. */
export function ApiButton({
  url,
  method = "POST",
  body,
  confirm,
  success,
  className,
  children,
  disabled,
}: {
  url: string;
  method?: "POST" | "PATCH" | "DELETE";
  body?: unknown;
  confirm?: string;
  success?: string;
  className?: string;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className ?? "btn btn-outline btn-sm"}
      disabled={busy || disabled}
      onClick={async () => {
        if (confirm && !window.confirm(confirm)) return;
        setBusy(true);
        try {
          await api(url, { method, body: body ?? {} });
          if (success) toast(success, "success");
          router.refresh();
        } catch (e) {
          toast(errorMessage(e), "error");
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy && <Spinner size={14} />}
      {children}
    </button>
  );
}

/** Button that asks for a note/reason in a modal before calling the API. */
export function NoteActionButton({
  label,
  title,
  description,
  url,
  method = "PATCH",
  body,
  noteKey = "note",
  required,
  className,
  submitLabel = "Confirm",
  success,
}: {
  label: React.ReactNode;
  title: string;
  description?: string;
  url: string;
  method?: "PATCH" | "POST";
  body: Record<string, unknown>;
  noteKey?: string;
  required?: boolean;
  className?: string;
  submitLabel?: string;
  success?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <>
      <button type="button" className={className ?? "btn btn-outline btn-sm"} onClick={() => setOpen(true)}>
        {label}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        description={description}
        size="sm"
        footer={
          <button
            className="btn btn-primary w-full"
            disabled={busy || (required && !note.trim())}
            onClick={async () => {
              setBusy(true);
              try {
                await api(url, { method, body: { ...body, [noteKey]: note.trim() || null } });
                if (success) toast(success, "success");
                setOpen(false);
                setNote("");
                router.refresh();
              } catch (e) {
                toast(errorMessage(e), "error");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy && <Spinner size={16} />} {submitLabel}
          </button>
        }
      >
        <Field label={required ? "Reason (required)" : "Note (optional)"} htmlFor="note-input">
          <textarea id="note-input" className="input" rows={4} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
        </Field>
      </Modal>
    </>
  );
}

export function EnquiryControls({ id, status, note }: { id: string; status: keyof typeof ENQUIRY_STATUS_LABEL; note: string | null }) {
  const router = useRouter();
  const toast = useToast();
  const [value, setValue] = useState(status);
  const [text, setText] = useState(note ?? "");
  const [busy, setBusy] = useState(false);
  const save = async (patch: Record<string, unknown>) => {
    setBusy(true);
    try {
      await api(`/api/enquiries/${id}`, { method: "PATCH", body: patch });
      toast("Enquiry updated.", "success");
      router.refresh();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <select
        aria-label="Enquiry status"
        className="input h-9 w-auto text-sm"
        value={value}
        disabled={busy}
        onChange={(e) => {
          const v = e.target.value as typeof status;
          setValue(v);
          void save({ status: v });
        }}
      >
        {Object.entries(ENQUIRY_STATUS_LABEL).map(([k, l]) => (
          <option key={k} value={k}>
            {l}
          </option>
        ))}
      </select>
      <input className="input h-9 flex-1 text-sm" placeholder="Private note (only you see this)" value={text} onChange={(e) => setText(e.target.value)} aria-label="Private note" />
      <button className="btn btn-outline btn-sm" disabled={busy || text === (note ?? "")} onClick={() => save({ ownerNote: text })}>
        Save note
      </button>
    </div>
  );
}

function istISO(offsetDays: number) {
  return new Date(Date.now() + 5.5 * 3600_000 + offsetDays * 86400_000).toISOString().slice(0, 10);
}

export function RescheduleButton({ visitId, propertyId }: { visitId: string; propertyId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(istISO(1));
  const [slots, setSlots] = useState<{ slot: string; available: boolean }[] | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSlots(null);
    setSlot(null);
    api<{ slots: { slot: string; available: boolean }[] }>(`/api/properties/${propertyId}/slots?date=${date}`)
      .then((r) => setSlots(r.slots))
      .catch(() => setSlots([]));
  }, [open, date, propertyId]);

  return (
    <>
      <button className="btn btn-outline btn-sm" onClick={() => setOpen(true)}>
        Reschedule
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Propose a new time"
        size="sm"
        footer={
          <button
            className="btn btn-primary w-full"
            disabled={!slot || busy}
            onClick={async () => {
              setBusy(true);
              try {
                await api(`/api/visits/${visitId}`, { method: "PATCH", body: { action: "reschedule", visitDate: date, timeSlot: slot, note: note || null } });
                toast("Visit rescheduled — the visitor has been notified.", "success");
                setOpen(false);
                router.refresh();
              } catch (e) {
                toast(errorMessage(e), "error");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy && <Spinner size={16} />} Reschedule visit
          </button>
        }
      >
        <div className="space-y-4">
          <Field label="New date" htmlFor="rs-date">
            <input id="rs-date" type="date" className="input" min={istISO(0)} max={istISO(VISIT_BOOKING_DAYS_AHEAD)} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <div>
            <p className="field-label">Time slot</p>
            {!slots ? (
              <Spinner />
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {slots.map((s) => (
                  <button
                    key={s.slot}
                    type="button"
                    disabled={!s.available}
                    onClick={() => setSlot(s.slot)}
                    className={cn("h-10 rounded-xl border text-sm font-semibold disabled:opacity-40", slot === s.slot ? "border-mint bg-mint text-on" : "border-line")}
                  >
                    {slotLabel(s.slot)}
                  </button>
                ))}
              </div>
            )}
          </div>
          <Field label="Message to the visitor (optional)" htmlFor="rs-note">
            <textarea id="rs-note" className="input" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
      </Modal>
    </>
  );
}

export function MarkAllRead() {
  return (
    <ApiButton url="/api/notifications" method="PATCH" body={{ all: true }} success="All notifications marked as read.">
      Mark all as read
    </ApiButton>
  );
}
