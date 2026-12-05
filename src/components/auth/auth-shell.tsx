import Image from "next/image";
import type { ReactNode } from "react";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="container-page grid min-h-[calc(100dvh-4rem)] items-center gap-10 py-10 lg:grid-cols-2">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-3xl font-extrabold">{title}</h1>
        <p className="mb-7 mt-1.5 text-muted">{subtitle}</p>
        {children}
      </div>
      <div className="relative hidden h-[640px] overflow-hidden rounded-[2rem] lg:block">
        <Image src="/images/sample/living-5.jpg" alt="" fill sizes="640px" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06201B]/85 via-[#06201B]/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-10 text-white">
          <p className="text-2xl font-extrabold leading-snug">Search, shortlist and visit properties across Vizag — all in one place.</p>
          <p className="mt-2 text-white/70">Save properties, track enquiries and manage visit bookings from your dashboard.</p>
        </div>
      </div>
    </div>
  );
}
