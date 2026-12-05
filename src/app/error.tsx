"use client";

import { TriangleExclamationPoint } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="container-page grid min-h-[60vh] place-items-center py-16 text-center">
      <div>
        <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-error/25 text-danger">
          <TriangleExclamationPoint size={28} />
        </div>
        <h1 className="mt-5 text-3xl font-extrabold">Something went wrong</h1>
        <p className="mx-auto mt-2 max-w-md text-muted">An unexpected error occurred. Please try again — if it keeps happening, let us know through the contact page.</p>
        {error.digest && <p className="mt-2 font-mono text-xs text-subtle">Error ref: {error.digest}</p>}
        <div className="mt-6 flex justify-center gap-2">
          <button className="btn btn-primary" onClick={reset}>
            Try again
          </button>
          <Link href="/" className="btn btn-outline">
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
