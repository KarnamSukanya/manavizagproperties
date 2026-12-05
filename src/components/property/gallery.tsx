"use client";

import { ChevronLeft, ChevronRight, Expand, Images, Play, View, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/format";
import { PropertyImage } from "./property-image";

interface Img {
  id: string;
  url: string;
  kind: string;
  caption: string | null;
}

function embedUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{6,})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return null;
}

export function Gallery({ images, title, videoUrl, virtualTourUrl }: { images: Img[]; title: string; videoUrl: string | null; virtualTourUrl: string | null }) {
  const photos = images.filter((i) => i.kind !== "floor_plan");
  const plans = images.filter((i) => i.kind === "floor_plan");
  const [tab, setTab] = useState<"photos" | "plans" | "video">("photos");
  const list = tab === "plans" ? plans : photos;
  const [lightbox, setLightbox] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const open = (i: number) => {
    setLightbox(i);
    dialog.current?.showModal();
  };
  const close = () => {
    dialog.current?.close();
    setLightbox(null);
  };
  const go = useCallback((d: number) => setLightbox((i) => (i == null ? i : (i + d + list.length) % list.length)), [list.length]);

  useEffect(() => {
    if (lightbox == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, go]);

  // Swipe in the lightbox
  const touchX = useRef<number | null>(null);

  const video = videoUrl ? embedUrl(videoUrl) : null;
  const tabs = [
    { id: "photos" as const, label: `Photos (${photos.length})`, show: true },
    { id: "plans" as const, label: `Floor plans (${plans.length})`, show: plans.length > 0 },
    { id: "video" as const, label: "Video", show: Boolean(videoUrl) },
  ].filter((x) => x.show);

  return (
    <div>
      {tabs.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Media">
          {tabs.map((x) => (
            <button key={x.id} role="tab" aria-selected={tab === x.id} data-active={tab === x.id} className="chip h-9" onClick={() => setTab(x.id)}>
              {x.id === "video" && <Play size={14} />} {x.label}
            </button>
          ))}
          {virtualTourUrl && (
            <a href={virtualTourUrl} target="_blank" rel="noopener noreferrer" className="chip h-9">
              <View size={14} /> Virtual tour
            </a>
          )}
        </div>
      )}

      {tab === "video" && videoUrl ? (
        <div className="relative aspect-video overflow-hidden rounded-3xl bg-black">
          {video ? (
            <iframe src={video} title={`${title} — video`} className="absolute inset-0 size-full" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
          ) : (
            <video src={videoUrl} controls preload="metadata" className="absolute inset-0 size-full" />
          )}
        </div>
      ) : list.length === 0 ? (
        <div className="relative aspect-[16/9] overflow-hidden rounded-3xl bg-s2">
          <PropertyImage src={null} alt={title} sizes="100vw" />
        </div>
      ) : (
        <div className={cn("grid gap-2.5", list.length >= 3 ? "sm:grid-cols-[2fr_1fr] sm:grid-rows-2" : "")}>
          <button
            type="button"
            onClick={() => open(0)}
            className={cn("group relative overflow-hidden rounded-3xl bg-s2", list.length >= 3 ? "aspect-[4/3] sm:row-span-2 sm:aspect-auto sm:min-h-[440px]" : "aspect-[16/9]")}
            aria-label="Open gallery"
          >
            <PropertyImage src={list[0].url} alt={list[0].caption ?? `${title} — main photo`} sizes="(min-width: 1024px) 800px, 100vw" priority className="transition duration-500 group-hover:scale-[1.02]" />
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs font-semibold text-white">
              <Images size={14} /> {list.length} {tab === "plans" ? "floor plans" : "photos"}
            </span>
          </button>
          {list.length >= 3 &&
            list.slice(1, 3).map((img, i) => (
              <button key={img.id} type="button" onClick={() => open(i + 1)} className="group relative hidden overflow-hidden rounded-3xl bg-s2 sm:block" aria-label={`Open photo ${i + 2}`}>
                <PropertyImage src={img.url} alt={img.caption ?? `${title} — photo ${i + 2}`} sizes="400px" className="transition duration-500 group-hover:scale-[1.03]" />
                {i === 1 && list.length > 3 && (
                  <span className="absolute inset-0 grid place-items-center bg-black/45 text-lg font-bold text-white">+{list.length - 3} more</span>
                )}
              </button>
            ))}
        </div>
      )}

      {list.length > 1 && tab !== "video" && (
        <div className="scrollbar-none mt-2.5 flex gap-2 overflow-x-auto sm:hidden">
          {list.map((img, i) => (
            <button key={img.id} onClick={() => open(i)} className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-s2" aria-label={`Open photo ${i + 1}`}>
              <PropertyImage src={img.url} alt="" sizes="96px" />
            </button>
          ))}
        </div>
      )}

      <dialog
        ref={dialog}
        className="mvp-dialog m-0 h-dvh max-h-none w-screen max-w-none bg-black/95 p-0 text-white backdrop:bg-black/90"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        aria-label="Photo viewer"
      >
        {lightbox != null && list[lightbox] && (
          <div
            className="flex h-full flex-col"
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchX.current == null) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
              touchX.current = null;
            }}
          >
            <div className="flex items-center justify-between p-4">
              <p className="text-sm font-semibold text-white/80">
                {lightbox + 1} / {list.length}
                {list[lightbox].caption && <span className="ml-3 text-white">{list[lightbox].caption}</span>}
              </p>
              <button className="grid size-11 place-items-center rounded-full hover:bg-white/10" onClick={close} aria-label="Close viewer">
                <X size={24} />
              </button>
            </div>
            <div className="relative flex-1">
              <Image
                key={list[lightbox].id}
                src={list[lightbox].url}
                alt={list[lightbox].caption ?? `${title} — photo ${lightbox + 1}`}
                fill
                sizes="100vw"
                className="animate-fade-up object-contain"
                unoptimized={list[lightbox].url.startsWith("/api/files/")}
              />
              {list.length > 1 && (
                <>
                  <button className="absolute left-3 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/20" onClick={() => go(-1)} aria-label="Previous photo">
                    <ChevronLeft size={26} />
                  </button>
                  <button className="absolute right-3 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/20" onClick={() => go(1)} aria-label="Next photo">
                    <ChevronRight size={26} />
                  </button>
                </>
              )}
            </div>
            <div className="scrollbar-none flex justify-center gap-2 overflow-x-auto p-4">
              {list.map((img, i) => (
                <button
                  key={img.id}
                  onClick={() => setLightbox(i)}
                  className={cn("relative h-14 w-20 shrink-0 overflow-hidden rounded-lg opacity-60 transition", i === lightbox && "opacity-100 ring-2 ring-mint")}
                  aria-label={`Show photo ${i + 1}`}
                >
                  <PropertyImage src={img.url} alt="" sizes="80px" />
                </button>
              ))}
            </div>
          </div>
        )}
      </dialog>
      {list.length > 0 && tab !== "video" && (
        <button onClick={() => open(0)} className="mt-2 hidden items-center gap-1.5 text-sm font-semibold text-accent hover:underline sm:inline-flex">
          <Expand size={14} /> View all in full screen
        </button>
      )}
    </div>
  );
}
