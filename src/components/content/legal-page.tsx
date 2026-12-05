import type { ReactNode } from "react";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <div className="container-page max-w-3xl py-12">
      <p className="eyebrow mb-3">Legal</p>
      <h1 className="text-4xl font-extrabold">{title}</h1>
      <p className="mt-2 text-sm text-subtle">Last updated: {updated}</p>
      <p className="mt-6 rounded-2xl border border-dashed border-warning bg-warning/10 p-4 text-sm text-muted">
        Template text — have this page reviewed by a qualified legal professional and completed with your registered business details before launch.
      </p>
      <div className="prose-legal mt-6">{children}</div>
    </div>
  );
}
