"use client";

import { ArrowLeft, ArrowRight, FileText, GripVertical, ImagePlus, Lock, Trash, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { UPLOAD_LIMITS } from "@/lib/constants";
import { cn } from "@/lib/format";
import { PropertyImage } from "../property/property-image";

export interface MediaItem {
  key: string;
  url: string;
  kind: "exterior" | "interior" | "floor_plan" | "general";
  caption?: string | null;
}
export interface DocItem {
  key: string;
  fileName: string;
  docType?: string | null;
}

interface Pending {
  id: number;
  name: string;
  progress: number;
  error?: string;
}

export function uploadFile(file: File, kind: "image" | "video" | "document", onProgress: (p: number) => void) {
  return new Promise<{ key: string; url: string | null; name: string }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/uploads");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      let data: { error?: string; key?: string; url?: string | null; name?: string } = {};
      try {
        data = JSON.parse(xhr.responseText || "{}");
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300 && data.key) resolve({ key: data.key, url: data.url ?? null, name: data.name ?? file.name });
      else reject(new Error(data.error || (xhr.status === 401 ? "Please log in again." : "Upload failed.")));
    };
    xhr.onerror = () => reject(new Error("Network error during upload."));
    const fd = new FormData();
    fd.append("file", file);
    fd.append("kind", kind);
    xhr.send(fd);
  });
}

function useUploads() {
  const [pending, setPending] = useState<Pending[]>([]);
  const seq = useRef(0);
  const run = async (files: File[], kind: "image" | "video" | "document", onDone: (r: { key: string; url: string | null; name: string }) => void) => {
    const limits = UPLOAD_LIMITS[kind];
    for (const file of files) {
      const id = ++seq.current;
      if (file.size > limits.maxBytes) {
        setPending((p) => [...p, { id, name: file.name, progress: 0, error: `Too large (max ${Math.round(limits.maxBytes / 1048576)} MB)` }]);
        continue;
      }
      setPending((p) => [...p, { id, name: file.name, progress: 0 }]);
      try {
        const r = await uploadFile(file, kind, (progress) => setPending((p) => p.map((x) => (x.id === id ? { ...x, progress } : x))));
        setPending((p) => p.filter((x) => x.id !== id));
        onDone(r);
      } catch (e) {
        setPending((p) => p.map((x) => (x.id === id ? { ...x, error: e instanceof Error ? e.message : "Upload failed" } : x)));
      }
    }
  };
  const dismiss = (id: number) => setPending((p) => p.filter((x) => x.id !== id));
  return { pending, run, dismiss };
}

function PendingList({ pending, dismiss }: { pending: Pending[]; dismiss: (id: number) => void }) {
  if (!pending.length) return null;
  return (
    <ul className="mt-3 space-y-2" aria-live="polite">
      {pending.map((p) => (
        <li key={p.id} className="rounded-xl border border-line bg-s1 px-3 py-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-medium">{p.name}</span>
            {p.error ? (
              <button type="button" className="text-xs font-semibold text-subtle hover:text-fg" onClick={() => dismiss(p.id)}>
                Dismiss
              </button>
            ) : (
              <span className="text-xs font-bold tabular-nums text-muted">{Math.round(p.progress * 100)}%</span>
            )}
          </div>
          {p.error ? (
            <p className="mt-1 text-xs font-medium text-danger">{p.error}</p>
          ) : (
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-s3">
              <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${Math.max(4, p.progress * 100)}%` }} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function DropZone({ onFiles, accept, label, hint, multiple = true }: { onFiles: (f: File[]) => void; accept: string; label: string; hint: string; multiple?: boolean }) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onFiles(Array.from(e.dataTransfer.files));
      }}
      className={cn("rounded-2xl border-2 border-dashed p-6 text-center transition", over ? "border-accent bg-mint/20" : "border-line bg-s2/50")}
    >
      <Upload size={26} className="mx-auto text-accent" />
      <p className="mt-2 font-semibold">{label}</p>
      <p className="mt-0.5 text-xs text-subtle">{hint}</p>
      <button type="button" className="btn btn-outline btn-sm mt-3" onClick={() => input.current?.click()}>
        <ImagePlus size={15} /> Choose files
      </button>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(e) => {
          onFiles(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
    </div>
  );
}

/** Photos / floor plans with preview, progress, remove and reorder (drag or arrow buttons). */
export function ImageUploader({
  items,
  onChange,
  floorPlans,
}: {
  items: MediaItem[];
  onChange: (items: MediaItem[]) => void;
  floorPlans?: boolean;
}) {
  const { pending, run, dismiss } = useUploads();
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const latest = useRef(items);
  latest.current = items;

  const add = (files: File[]) =>
    run(files, "image", (r) => {
      latest.current = [...latest.current, { key: r.key, url: r.url!, kind: floorPlans ? "floor_plan" : "general", caption: null }];
      onChange(latest.current);
    });
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x);
    onChange(next);
  };

  return (
    <div>
      <DropZone
        onFiles={add}
        accept="image/jpeg,image/png,image/webp"
        label={floorPlans ? "Upload floor plans" : "Drag & drop property photos"}
        hint="JPG, PNG or WebP · up to 10 MB each"
      />
      <PendingList pending={pending} dismiss={dismiss} />
      {items.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((img, i) => (
            <li
              key={img.key}
              draggable
              onDragStart={() => setDragIndex(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex != null) move(dragIndex, i);
                setDragIndex(null);
              }}
              className={cn("overflow-hidden rounded-2xl border border-line bg-s1", dragIndex === i && "opacity-50")}
            >
              <div className="relative aspect-[4/3] bg-s2">
                <PropertyImage src={img.url} alt={`Upload ${i + 1}`} sizes="240px" />
                {i === 0 && !floorPlans && <span className="badge badge-sale absolute left-2 top-2">Cover</span>}
                <span className="absolute right-2 top-2 grid size-7 cursor-grab place-items-center rounded-lg bg-black/50 text-white" title="Drag to reorder" aria-hidden>
                  <GripVertical size={15} />
                </span>
              </div>
              <div className="space-y-2 p-2">
                {!floorPlans && (
                  <select
                    aria-label={`Photo ${i + 1} type`}
                    className="input h-8 px-2 text-xs"
                    value={img.kind}
                    onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, kind: e.target.value as MediaItem["kind"] } : x)))}
                  >
                    <option value="general">General</option>
                    <option value="exterior">Exterior</option>
                    <option value="interior">Interior</option>
                  </select>
                )}
                <div className="flex items-center justify-between">
                  <div className="flex gap-1">
                    <button type="button" className="btn btn-ghost btn-icon size-8" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label="Move earlier">
                      <ArrowLeft size={15} />
                    </button>
                    <button type="button" className="btn btn-ghost btn-icon size-8" onClick={() => move(i, i + 1)} disabled={i === items.length - 1} aria-label="Move later">
                      <ArrowRight size={15} />
                    </button>
                  </div>
                  <button type="button" className="btn btn-ghost btn-icon size-8 text-danger" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={`Remove photo ${i + 1}`}>
                    <Trash size={15} />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function VideoUploader({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  const { pending, run, dismiss } = useUploads();
  const isLink = value && /^https?:\/\//.test(value);
  return (
    <div className="space-y-3">
      {value ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-s1 px-3 py-2.5 text-sm">
          <span className="truncate font-medium">{isLink ? value : "Uploaded video"}</span>
          <button type="button" className="btn btn-ghost btn-sm text-danger" onClick={() => onChange(null)}>
            Remove
          </button>
        </div>
      ) : (
        <>
          <DropZone onFiles={(f) => run(f.slice(0, 1), "video", (r) => onChange(r.url))} accept="video/mp4,video/webm,video/quicktime" label="Upload a walkthrough video" hint="MP4, WebM or MOV · up to 80 MB" multiple={false} />
          <PendingList pending={pending} dismiss={dismiss} />
          <div className="flex items-center gap-2 text-xs font-semibold text-subtle">
            <span className="h-px flex-1 bg-line" /> or paste a YouTube / Vimeo link <span className="h-px flex-1 bg-line" />
          </div>
          <input
            className="input"
            placeholder="https://youtu.be/…"
            onBlur={(e) => {
              const v = e.target.value.trim();
              if (/^https:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com)\//i.test(v)) onChange(v);
            }}
          />
        </>
      )}
    </div>
  );
}

const DOC_TYPES = ["Sale deed", "Approved building plan", "Property tax receipt", "Encumbrance certificate", "Occupancy certificate", "Other"];

export function DocumentUploader({ items, onChange }: { items: DocItem[]; onChange: (d: DocItem[]) => void }) {
  const { pending, run, dismiss } = useUploads();
  const latest = useRef(items);
  latest.current = items;
  return (
    <div>
      <p className="mb-3 flex items-center gap-2 rounded-xl bg-s2 px-3 py-2 text-xs font-semibold text-muted">
        <Lock size={14} /> Private — documents are visible only to you and our verification team, never on the public listing.
      </p>
      <DropZone
        onFiles={(files) =>
          run(files, "document", (r) => {
            latest.current = [...latest.current, { key: r.key, fileName: r.name, docType: "Other" }];
            onChange(latest.current);
          })
        }
        accept="application/pdf,image/jpeg,image/png"
        label="Upload property documents (optional)"
        hint="PDF, JPG or PNG · up to 15 MB each"
      />
      <PendingList pending={pending} dismiss={dismiss} />
      {items.length > 0 && (
        <ul className="mt-3 space-y-2">
          {items.map((d, i) => (
            <li key={d.key} className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-s1 px-3 py-2">
              <FileText size={16} className="text-accent" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{d.fileName}</span>
              <select
                aria-label="Document type"
                className="input h-8 w-auto px-2 text-xs"
                value={d.docType ?? "Other"}
                onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, docType: e.target.value } : x)))}
              >
                {DOC_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <button type="button" className="btn btn-ghost btn-icon size-8 text-danger" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={`Remove ${d.fileName}`}>
                <Trash size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
