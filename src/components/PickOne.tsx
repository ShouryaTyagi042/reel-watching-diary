"use client";

import Link from "next/link";
import { useState } from "react";
import { DiceFive, X } from "@phosphor-icons/react";
import { Cover } from "./Cover";
import { Dialog } from "./Dialog";
import { creditLine, hrefOf, KINDS, type Item } from "@/lib/kinds";

/** For the evening nobody can decide. Never offers a sequel before its first film. */
export function PickOne({ items }: { items: Item[] }) {
  const [at, setAt] = useState<number | null>(null);
  if (items.length < 2) return null;
  const pick = at === null ? null : items[at];
  // Any but the one showing.
  const again = () => setAt((n) => (n === null ? Math.floor(Math.random() * items.length) : (n + 1 + Math.floor(Math.random() * (items.length - 1))) % items.length));

  return (
    <>
      <button type="button" onClick={again} className="btn btn-primary"><DiceFive size={18} weight="fill" aria-hidden /> Pick something for me</button>
      <Dialog open={!!pick} onClose={() => setAt(null)} label="A suggestion" className="sheet w-full max-w-sm">
        {pick && (
          <div className="p-6 text-center">
            <div className="flex justify-end"><button type="button" onClick={() => setAt(null)} aria-label="Close" className="btn-icon -mr-3 -mt-3"><X size={17} /></button></div>
            <Cover key={pick.id} title={pick.title} src={pick.cover} kind={pick.kind} sizes="192px" className="mx-auto w-48 animate-[arrive_220ms_ease-out] shadow-[var(--lift)]" />
            <div aria-live="polite" className="mt-5">
              <h2 className="display text-2xl">{pick.title}</h2>
              <p className="meta mt-1.5">{creditLine(pick)}</p>
              {pick.genres.length > 0 && <p className="meta">{pick.genres.map((g) => g.name).join(", ")}</p>}
            </div>
            <div className="mt-6 flex justify-center gap-2">
              <button type="button" onClick={again} className="btn">Another</button>
              <Link href={hrefOf(pick)} className="btn btn-primary">Open {KINDS[pick.kind].one}</Link>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
