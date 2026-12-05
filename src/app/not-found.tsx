import { MapPinOff } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page grid min-h-[60vh] place-items-center py-16 text-center">
      <div>
        <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-s2 text-accent">
          <MapPinOff size={28} />
        </div>
        <h1 className="mt-5 text-3xl font-extrabold">We couldn&apos;t find that page</h1>
        <p className="mx-auto mt-2 max-w-md text-muted">The property may have been sold, rented or removed, or the link may be incorrect.</p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/search" className="btn btn-primary">
            Search properties
          </Link>
          <Link href="/" className="btn btn-outline">
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
