"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { MagnifyingGlass, Plus } from "@phosphor-icons/react";
import { Dialog } from "./Dialog";
import type { Hit, HitGroup } from "@/lib/search";

/** Everything the search can put under the cursor. */
type Choice = Pick<Hit, "key" | "href" | "title"> & Partial<Hit> & { add?: boolean };

const PLACES: Choice[] = [
  { key: "diary", href: "/diary", title: "Diary" },
  { key: "library", href: "/library", title: "Library" },
  { key: "watchlist", href: "/watchlist", title: "Watchlist" },
  { key: "lines", href: "/quotes", title: "Lines" },
];

/** One search over everything, reached with Cmd+K or / from any page. */
export function SearchDialog({ open, onClose, admin }: { open: boolean; onClose: () => void; admin: boolean }) {
  return (
    <Dialog open={open} onClose={onClose} label="Search" className="sheet w-full max-w-xl max-sm:h-[85dvh] sm:mt-[12vh] sm:mb-auto">
      <SearchPanel admin={admin} onClose={onClose} />
    </Dialog>
  );
}

function SearchPanel({ admin, onClose }: { admin: boolean; onClose: () => void }) {
  const router = useRouter();
  const id = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<{ q: string; groups: HitGroup[]; failed?: boolean }>({ q: "", groups: [] });
  const [at, setAt] = useState(0);
  const query = q.trim();

  useEffect(() => {
    if (!query) { setFound({ q: "", groups: [] }); return; }
    const stop = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: stop.signal });
        if (!res.ok) throw new Error();
        setFound({ q: query, groups: (await res.json()).groups });
        setAt(0);
      } catch {
        if (!stop.signal.aborted) setFound({ q: query, groups: [], failed: true });
      }
    }, 120);
    return () => { stop.abort(); window.clearTimeout(t); };
  }, [query]);

  const groups: { title: string; choices: Choice[]; more?: number }[] = query
    ? found.groups.map((g) => ({ title: g.title, choices: g.hits, more: g.more }))
    : [{ title: "Go to", choices: PLACES }];
  if (admin && query && found.q === query) {
    groups.push({ title: "Not here yet?", choices: [{ key: "add", href: `/add?title=${encodeURIComponent(query)}`, title: `Add “${query}”`, add: true }] });
  }
  const flat = groups.flatMap((g) => g.choices);

  function go(c: Choice | undefined) {
    if (!c) return;
    onClose();
    router.push(c.href);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (step && flat.length) {
      e.preventDefault();
      const next = (at + step + flat.length) % flat.length;
      setAt(next);
      listRef.current?.querySelector(`[data-n="${next}"]`)?.scrollIntoView({ block: "nearest" });
    }
    if (e.key === "Enter") { e.preventDefault(); go(flat[at]); }
  }

  let n = -1;
  return (
    <div className="flex h-full max-h-[inherit] flex-col sm:max-h-[70vh]">
      <div className="flex items-center gap-3 border-b border-line px-4">
        <MagnifyingGlass size={18} className="shrink-0 text-faint" aria-hidden />
        <input
          autoFocus
          type="search"
          role="combobox"
          aria-expanded="true"
          aria-controls={id}
          aria-activedescendant={flat[at] ? `${id}-${at}` : undefined}
          aria-label="Search the archive"
          placeholder="Search titles, people, genres, lines"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKeyDown}
          className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-faint"
        />
        <button type="button" onClick={onClose} className="btn btn-plain -mr-2 min-h-9 px-2.5">Close</button>
      </div>

      <div ref={listRef} id={id} role="listbox" aria-label="Results" className="min-h-0 flex-1 overflow-y-auto p-2">
        {query && found.q === query && found.groups.length === 0 && (
          <p className="px-3 py-6 text-center text-dim">
            {found.failed ? "The search could not be reached. Try again in a moment." : `Nothing matches “${query}”.`}
          </p>
        )}
        {groups.map((g) => (
          <div key={g.title} role="group" aria-label={g.title} className="pb-2">
            <p className="label px-3 pb-1 pt-2.5">{g.title}</p>
            {g.choices.map((c) => {
              n++;
              const mine = n;
              return (
                <div
                  key={c.key}
                  id={`${id}-${mine}`}
                  data-n={mine}
                  role="option"
                  aria-selected={at === mine}
                  onMouseMove={() => at !== mine && setAt(mine)}
                  onClick={() => go(c)}
                  className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-control px-3 py-1.5 ${at === mine ? "bg-surface-2" : ""}`}
                >
                  <Thumb c={c} />
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate ${g.title === "Lines" ? "words" : "font-medium"}`}>{c.title}</span>
                    {c.detail && <span className="meta block truncate">{c.detail}</span>}
                  </span>
                  {c.kind && <span className="label shrink-0 capitalize">{c.kind}</span>}
                </div>
              );
            })}
            {g.title === "In the archive" && !!g.more && (
              <button type="button" onClick={() => go({ key: "all", title: "", href: `/library?q=${encodeURIComponent(query)}` })} className="link meta px-3 py-2">
                {g.more} more in the library
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Thumb({ c }: { c: Choice }) {
  if (c.add) return <span className="grid w-7 place-items-center text-accent"><Plus size={17} weight="bold" aria-hidden /></span>;
  if (!c.shape || c.shape === "none") return null;
  const box = c.shape === "face" ? "h-9 w-9 !rounded-full" : "h-10 w-7";
  return (
    <span className={`well shrink-0 ${box}`}>
      {c.image && <Image src={c.image} alt="" fill sizes="40px" className={`object-cover ${c.shape === "face" ? "object-[50%_20%]" : ""}`} />}
    </span>
  );
}
