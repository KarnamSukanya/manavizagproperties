"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/format";

/** Accessible modal / drawer built on the native <dialog> (focus trap + Esc handled by the browser). */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  variant = "center",
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  variant?: "center" | "drawer";
  size?: "sm" | "md" | "lg";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const width = variant === "drawer" ? "sm:w-[440px]" : size === "sm" ? "w-[min(100vw-2rem,26rem)]" : size === "lg" ? "w-[min(100vw-2rem,48rem)]" : "w-[min(100vw-2rem,34rem)]";

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={cn("mvp-dialog", variant === "drawer" && "mvp-drawer")}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {open && (
        <div
          className={cn(
            "flex flex-col bg-s1 text-fg",
            width,
            variant === "drawer" ? "h-full rounded-t-3xl sm:rounded-none sm:rounded-l-3xl" : "max-h-[min(92dvh,56rem)] rounded-3xl",
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
            <div>
              <h2 id={titleId} className="text-lg font-bold">
                {title}
              </h2>
              {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
            </div>
            <button type="button" className="btn btn-ghost btn-icon -mr-2 shrink-0" onClick={onClose} aria-label="Close">
              <X size={20} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
          {footer && <div className="border-t border-line px-5 py-4 sm:px-6">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
