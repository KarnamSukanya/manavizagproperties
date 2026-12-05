"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ROLE_LABEL } from "@/lib/constants";
import { api, errorMessage } from "@/lib/client/api";
import { useToast } from "../providers";
import { ApiButton, NoteActionButton } from "../dashboard/actions";
import { Field, Spinner } from "../ui/misc";
import { Modal } from "../ui/modal";

export function PropertyModeration({ id, status, isFeatured, isVerified, compact }: { id: string; status: string; isFeatured: boolean; isVerified: boolean; compact?: boolean }) {
  const url = `/api/admin/properties/${id}`;
  const sm = "btn btn-outline btn-sm";
  return (
    <div className="flex flex-wrap gap-2">
      {["pending", "rejected", "inactive"].includes(status) && (
        <ApiButton url={url} method="PATCH" body={{ action: "approve" }} success="Listing approved and owner notified." className="btn btn-primary btn-sm">
          Approve
        </ApiButton>
      )}
      {status === "pending" && (
        <NoteActionButton label="Reject" title="Reject listing" description="The owner sees this reason and can edit & resubmit." url={url} body={{ action: "reject" }} required className="btn btn-danger btn-sm" submitLabel="Reject listing" success="Listing rejected." />
      )}
      {!compact && status === "approved" && (
        <ApiButton url={url} method="PATCH" body={{ action: isFeatured ? "unfeature" : "feature" }} success={isFeatured ? "Removed from featured." : "Featured on the homepage."} className={sm}>
          {isFeatured ? "Unfeature" : "Feature"}
        </ApiButton>
      )}
      {!compact &&
        (isVerified ? (
          <NoteActionButton label="Remove verification" title="Remove verified badge" url={url} body={{ action: "unverify" }} className={sm} submitLabel="Remove badge" success="Verification removed." />
        ) : (
          <NoteActionButton
            label="Mark verified"
            title="Mark listing as verified"
            description="Only verify after checking the details (e.g. documents, site visit). The note is shown on the listing."
            url={url}
            body={{ action: "verify" }}
            required
            className={sm}
            submitLabel="Mark verified"
            success="Listing marked verified."
          />
        ))}
      {!compact && status === "approved" && (
        <NoteActionButton label="Unpublish" title="Unpublish listing" url={url} body={{ action: "unpublish" }} className={sm} submitLabel="Unpublish" success="Listing unpublished." />
      )}
      {!compact && (
        <ApiButton url={url} method="DELETE" confirm="Permanently remove this listing? The owner will be notified." success="Listing removed." className="btn btn-danger btn-sm">
          Remove
        </ApiButton>
      )}
    </div>
  );
}

export function UserControls({ id, status, roles, emailVerified, phoneVerified, isSelf }: { id: string; status: string; roles: string[]; emailVerified: boolean; phoneVerified: boolean; isSelf: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [r, setR] = useState(roles);
  const [busy, setBusy] = useState(false);
  const patch = async (body: Record<string, unknown>, msg: string) => {
    setBusy(true);
    try {
      await api(`/api/admin/users/${id}`, { method: "PATCH", body });
      toast(msg, "success");
      router.refresh();
      return true;
    } catch (e) {
      toast(errorMessage(e), "error");
      return false;
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-wrap gap-2">
      <select
        aria-label="Account status"
        className="input h-8 w-auto px-2 text-xs"
        value={status}
        disabled={busy || isSelf}
        onChange={(e) => patch({ status: e.target.value }, `Account ${e.target.value}.`)}
      >
        <option value="active">Active</option>
        <option value="suspended">Suspended</option>
        <option value="blocked">Blocked</option>
      </select>
      <button className="btn btn-outline btn-sm h-8" onClick={() => setOpen(true)}>
        Roles
      </button>
      <button className="btn btn-outline btn-sm h-8" disabled={busy} onClick={() => patch({ verifyPhone: !phoneVerified }, phoneVerified ? "Phone marked unverified." : "Phone marked verified.")}>
        {phoneVerified ? "Unverify phone" : "Verify phone"}
      </button>
      <button className="btn btn-outline btn-sm h-8" disabled={busy} onClick={() => patch({ verifyEmail: !emailVerified }, emailVerified ? "Email marked unverified." : "Email marked verified.")}>
        {emailVerified ? "Unverify email" : "Verify email"}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Edit roles"
        size="sm"
        footer={
          <button className="btn btn-primary w-full" disabled={busy || !r.length} onClick={async () => (await patch({ roles: r }, "Roles updated.")) && setOpen(false)}>
            {busy && <Spinner size={16} />} Save roles
          </button>
        }
      >
        <div className="flex flex-wrap gap-2">
          {(Object.keys(ROLE_LABEL) as (keyof typeof ROLE_LABEL)[]).map((role) => (
            <button key={role} type="button" className="chip" aria-pressed={r.includes(role)} disabled={isSelf && role === "admin"} onClick={() => setR((x) => (x.includes(role) ? x.filter((y) => y !== role) : [...x, role]))}>
              {ROLE_LABEL[role]}
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}

export function AssignEnquiry({ id, assignedToId, staff }: { id: string; assignedToId: string | null; staff: { id: string; name: string }[] }) {
  const router = useRouter();
  const toast = useToast();
  return (
    <select
      aria-label="Assign enquiry"
      className="input h-8 w-auto px-2 text-xs"
      value={assignedToId ?? ""}
      onChange={async (e) => {
        try {
          await api(`/api/enquiries/${id}`, { method: "PATCH", body: { assignedToId: e.target.value || null } });
          toast("Enquiry assigned.", "success");
          router.refresh();
        } catch (err) {
          toast(errorMessage(err), "error");
        }
      }}
    >
      <option value="">Unassigned (owner)</option>
      {staff.map((s) => (
        <option key={s.id} value={s.id}>
          {s.name}
        </option>
      ))}
    </select>
  );
}

export function SimpleStatusSelect({ url, value, options }: { url: string; value: string; options: [string, string][] }) {
  const router = useRouter();
  const toast = useToast();
  return (
    <select
      aria-label="Status"
      className="input h-8 w-auto px-2 text-xs"
      value={value}
      onChange={async (e) => {
        try {
          await api(url, { method: "PATCH", body: { status: e.target.value } });
          toast("Status updated.", "success");
          router.refresh();
        } catch (err) {
          toast(errorMessage(err), "error");
        }
      }}
    >
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}

export interface LocalityFormValue {
  id?: string;
  name: string;
  slug: string;
  zone: string;
  pinCode: string;
  lat: number | "";
  lng: number | "";
  description: string;
  boundary: string;
  isActive: boolean;
  isPopular: boolean;
  sortOrder: number;
}

export function LocalityEditor({ value, label }: { value?: LocalityFormValue; label: string }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const blank: LocalityFormValue = { name: "", slug: "", zone: "", pinCode: "", lat: "", lng: "", description: "", boundary: "", isActive: true, isPopular: false, sortOrder: 100 };
  const [f, setF] = useState<LocalityFormValue>(value ?? blank);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      const body = { ...f, lat: Number(f.lat), lng: Number(f.lng), pinCode: f.pinCode || null, zone: f.zone || null, boundary: f.boundary || null, slug: f.slug || undefined };
      await api(value?.id ? `/api/admin/localities/${value.id}` : "/api/admin/localities", { method: value?.id ? "PATCH" : "POST", body });
      toast("Locality saved.", "success");
      setOpen(false);
      router.refresh();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button className={value ? "btn btn-outline btn-sm" : "btn btn-primary"} onClick={() => setOpen(true)}>
        {label}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={value ? `Edit ${value.name}` : "Add locality"}
        size="lg"
        footer={
          <button className="btn btn-primary w-full" disabled={busy || !f.name || f.lat === "" || f.lng === ""} onClick={save}>
            {busy && <Spinner size={16} />} Save locality
          </button>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="lf-name" required>
            <input id="lf-name" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </Field>
          <Field label="URL slug" htmlFor="lf-slug" hint="Leave blank to generate from the name">
            <input id="lf-slug" className="input" value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} />
          </Field>
          <Field label="Latitude" htmlFor="lf-lat" required>
            <input id="lf-lat" type="number" step="0.000001" className="input" value={f.lat} onChange={(e) => setF({ ...f, lat: e.target.value === "" ? "" : Number(e.target.value) })} />
          </Field>
          <Field label="Longitude" htmlFor="lf-lng" required>
            <input id="lf-lng" type="number" step="0.000001" className="input" value={f.lng} onChange={(e) => setF({ ...f, lng: e.target.value === "" ? "" : Number(e.target.value) })} />
          </Field>
          <Field label="Zone" htmlFor="lf-zone">
            <input id="lf-zone" className="input" value={f.zone} onChange={(e) => setF({ ...f, zone: e.target.value })} placeholder="e.g. North" />
          </Field>
          <Field label="PIN code" htmlFor="lf-pin">
            <input id="lf-pin" className="input" value={f.pinCode} onChange={(e) => setF({ ...f, pinCode: e.target.value })} />
          </Field>
          <Field label="Description" htmlFor="lf-desc" className="sm:col-span-2" hint="Shown on the locality landing page">
            <textarea id="lf-desc" className="input" rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          </Field>
          <Field label="Boundary (GeoJSON, optional)" htmlFor="lf-geo" className="sm:col-span-2" hint="Polygon or MultiPolygon drawn on the map when this locality is selected. Leave blank if you don't have reliable boundary data.">
            <textarea id="lf-geo" className="input font-mono text-xs" rows={4} value={f.boundary} onChange={(e) => setF({ ...f, boundary: e.target.value })} />
          </Field>
          <Field label="Sort order" htmlFor="lf-sort">
            <input id="lf-sort" type="number" className="input" value={f.sortOrder} onChange={(e) => setF({ ...f, sortOrder: Number(e.target.value) })} />
          </Field>
          <div className="flex flex-col justify-end gap-2 text-sm font-semibold">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="accent-[#0E6B5C]" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Active
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="accent-[#0E6B5C]" checked={f.isPopular} onChange={(e) => setF({ ...f, isPopular: e.target.checked })} /> Show on homepage
            </label>
          </div>
        </div>
      </Modal>
    </>
  );
}

export interface CategoryFormValue {
  id?: string;
  name: string;
  pluralName: string;
  slug: string;
  group: "residential" | "commercial" | "land" | "other";
  hasBedrooms: boolean;
  description: string;
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
}

export function CategoryEditor({ value, label }: { value?: CategoryFormValue; label: string }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<CategoryFormValue>(value ?? { name: "", pluralName: "", slug: "", group: "residential", hasBedrooms: true, description: "", imageUrl: "", isActive: true, sortOrder: 100 });
  const [busy, setBusy] = useState(false);
  return (
    <>
      <button className={value ? "btn btn-outline btn-sm" : "btn btn-primary"} onClick={() => setOpen(true)}>
        {label}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={value ? `Edit ${value.name}` : "Add property category"}
        footer={
          <button
            className="btn btn-primary w-full"
            disabled={busy || !f.name || !f.pluralName}
            onClick={async () => {
              setBusy(true);
              try {
                await api(value?.id ? `/api/admin/categories/${value.id}` : "/api/admin/categories", {
                  method: value?.id ? "PATCH" : "POST",
                  body: { ...f, slug: f.slug || undefined, description: f.description || null, imageUrl: f.imageUrl || null },
                });
                toast("Category saved.", "success");
                setOpen(false);
                router.refresh();
              } catch (e) {
                toast(errorMessage(e), "error");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy && <Spinner size={16} />} Save category
          </button>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name (singular)" htmlFor="cf-name" required>
            <input id="cf-name" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </Field>
          <Field label="Plural name" htmlFor="cf-plural" required>
            <input id="cf-plural" className="input" value={f.pluralName} onChange={(e) => setF({ ...f, pluralName: e.target.value })} />
          </Field>
          <Field label="URL slug" htmlFor="cf-slug" hint="Blank = from name">
            <input id="cf-slug" className="input" value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} />
          </Field>
          <Field label="Group" htmlFor="cf-group">
            <select id="cf-group" className="input" value={f.group} onChange={(e) => setF({ ...f, group: e.target.value as CategoryFormValue["group"] })}>
              <option value="residential">Residential</option>
              <option value="commercial">Commercial</option>
              <option value="land">Land</option>
              <option value="other">Other</option>
            </select>
          </Field>
          <Field label="Image path" htmlFor="cf-img" hint="e.g. /images/categories/villa.jpg">
            <input id="cf-img" className="input" value={f.imageUrl} onChange={(e) => setF({ ...f, imageUrl: e.target.value })} />
          </Field>
          <Field label="Sort order" htmlFor="cf-sort">
            <input id="cf-sort" type="number" className="input" value={f.sortOrder} onChange={(e) => setF({ ...f, sortOrder: Number(e.target.value) })} />
          </Field>
          <div className="flex gap-5 text-sm font-semibold sm:col-span-2">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="accent-[#0E6B5C]" checked={f.hasBedrooms} onChange={(e) => setF({ ...f, hasBedrooms: e.target.checked })} /> Has bedrooms / BHK
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="accent-[#0E6B5C]" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Active
            </label>
          </div>
        </div>
      </Modal>
    </>
  );
}
