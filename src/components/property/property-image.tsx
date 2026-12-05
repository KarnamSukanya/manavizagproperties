"use client";

import { House } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/format";

/** next/image with a graceful placeholder when there is no photo or it fails to load. */
export function PropertyImage({
  src,
  alt,
  sizes,
  priority,
  className,
}: {
  src: string | null | undefined;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={cn("absolute inset-0 grid place-items-center bg-gradient-to-br from-s2 to-s3 text-subtle", className)}>
        <div className="flex flex-col items-center gap-1.5 text-xs font-semibold">
          <House size={28} strokeWidth={1.5} />
          {src ? "Photo unavailable" : "No photos yet"}
        </div>
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={cn("object-cover", className)}
      onError={() => setFailed(true)}
      unoptimized={src.startsWith("/api/files/")}
    />
  );
}
