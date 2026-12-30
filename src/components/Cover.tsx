"use client";

import Image from "next/image";
import { useState } from "react";
import type { Kind } from "@/lib/kinds";

/**
 * Artwork, for anything.
 *
 * Film posters and books stand 2:3 and box art 3:4. Not every file obeys: some
 * posters arrive square or wide, and cropping those to fit cuts the title off.
 * When a file is much wider than its frame it is shown whole, over a blurred
 * copy of itself, so the wall keeps its rhythm and nothing is lost.
 *
 * With no artwork, or a file that fails to load, the title is set as a plain
 * printed cover instead. Never someone else's picture.
 */
export function Cover({
  title, src, kind = "film", by, sizes = "(max-width: 640px) 30vw, 180px", priority = false, native = false, className = "",
}: {
  title: string;
  src: string | null | undefined;
  kind?: Kind;
  by?: string;
  sizes?: string;
  priority?: boolean;
  /** Box art keeps its own 3:4 frame. In a mixed wall everything is 2:3. */
  native?: boolean;
  className?: string;
}) {
  const [wide, setWide] = useState(false);
  const [failed, setFailed] = useState(false);
  const frame = native && kind === "game" ? "aspect-[3/4]" : "aspect-[2/3]";

  if (!src || failed) {
    return (
      <div className={`well ${frame} @container flex flex-col justify-between p-[8%] ${className}`} role="img" aria-label={`${title}, no artwork`}>
        <span aria-hidden className="line-clamp-6 font-display text-[clamp(0.75rem,12cqw,1.75rem)] font-semibold leading-[1.1] tracking-tight text-dim [overflow-wrap:anywhere]">
          {title}
        </span>
        <span aria-hidden className="border-t border-line-strong pt-[6%] text-[clamp(0.625rem,7cqw,0.875rem)] leading-tight text-faint">
          {by || (kind === "article" ? "Article" : "")}
        </span>
      </div>
    );
  }

  return (
    <div className={`well ${frame} ${className}`}>
      {wide && (
        <Image src={src} alt="" aria-hidden fill sizes="64px" className="scale-125 object-cover opacity-70 blur-xl" />
      )}
      <Image
        src={src}
        alt=""
        fill
        sizes={sizes}
        priority={priority}
        draggable={false}
        onLoad={(e) => {
          const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
          setWide(w / h > (native && kind === "game" ? 0.92 : 0.86));
        }}
        onError={() => setFailed(true)}
        className={wide ? "object-contain" : "object-cover"}
      />
    </div>
  );
}
