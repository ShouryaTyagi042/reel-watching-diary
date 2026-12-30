"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ImageSquare } from "@phosphor-icons/react";
import { Dialog } from "./Dialog";
import { RatingSlider } from "./RatingSlider";
import { useShell } from "./Shell";
import { TagInput } from "./TagInput";
import { changes, toBody, type EntryValues } from "@/lib/entry-form";
import { dayOf } from "@/lib/format";
import { apiOf, hrefOf, isScreen, KINDS, stateOf, type Kind } from "@/lib/kinds";
import type { Suggestions } from "@/lib/queries";
import type { HitGroup } from "@/lib/search";
import { messageOf, send } from "@/lib/send";

const nowDay = () => dayOf(new Date().toISOString())!;
const KIND_LIST: Kind[] = ["film", "show", "book", "game", "article"];
const NOTE_HINT: Record<Kind, string> = {
  film: "What do you want to remember about it?", show: "What do you want to remember about it?",
  book: "Notes as you read. ### makes a heading, - a list, > a quotation.", game: "What was it like?", article: "What was worth keeping?",
};

/**
 * Adding and editing, for every kind of thing.
 *
 * Only the title is needed. What most entries want comes first; the rest is
 * there underneath. An edit sends only the fields that changed.
 */
export function EntryForm({ initial, slug, cover, known }: {
  initial: EntryValues;
  /** Present when editing. */
  slug?: string;
  cover?: string | null;
  known: Suggestions;
}) {
  const router = useRouter();
  const { say } = useShell();
  const [v, setV] = useState(initial);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Saved, but its artwork was not: a second press must not create it twice.
  const made = useRef<string | null>(null);

  const editing = !!slug;
  const { kind } = v;
  const info = KINDS[kind];
  const screen = isScreen(kind);
  const state = stateOf(kind, v.status || null);
  const put = (change: Partial<EntryValues>) => setV((was) => ({ ...was, ...change }));
  const text = (k: keyof EntryValues, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block">
      <span className="label mb-1.5 block">{label}</span>
      <input value={v[k] as string} onChange={(e) => put({ [k]: e.target.value })} className="field" {...props} />
    </label>
  );

  useEffect(() => {
    if (!file) { setPreview(null); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function setStatus(status: string) {
    // Newly finished most often means today. It can be changed or cleared.
    const done = ["done", "left"].includes(stateOf(kind, status || null));
    put({ status, day: done ? v.day || (status ? nowDay() : "") : "" });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!v.title.trim()) { setError("Give it a title first."); return; }
    setBusy(true);
    setError(null);
    try {
      let at = slug ?? made.current;
      if (at) {
        const body = editing ? changes(initial, v) : {};
        if (Object.keys(body).length) await send(apiOf({ kind: initial.kind, slug: at }), "PATCH", body);
      } else {
        const res = await send<{ slug: string }>(screen ? "/api/movies" : `/api/shelf/${info.many}`, "POST", toBody(v));
        at = made.current = res.slug;
      }
      if (file) {
        const body = new FormData();
        body.append("file", file);
        try {
          await send(`${apiOf({ kind, slug: at })}/${screen ? "poster" : "cover"}`, "POST", body);
        } catch (err) {
          throw new Error(`The entry is saved, but its artwork is not. ${messageOf(err)}`);
        }
      }
      say(editing ? `${v.title.trim()} saved` : `${v.title.trim()} added`);
      router.push(hrefOf({ kind, slug: at }));
      router.refresh();
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  }

  const art = preview ?? cover;
  return (
    <form onSubmit={save} noValidate className="mt-10 grid max-w-[60rem] gap-x-14 gap-y-8 md:grid-cols-[13rem_minmax(0,1fr)]">
      <div className="space-y-4 max-md:order-2">
        {kind !== "article" && (
          <label className="group block w-40 cursor-pointer md:w-full">
            <span className="label mb-1.5 block">{kind === "book" || kind === "game" ? "Cover" : "Poster"}</span>
            <span className="well flex aspect-[2/3] flex-col items-center justify-center gap-2 text-dim transition-colors group-hover:text-text has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-accent">
              {/* A local preview: next/image cannot optimise a blob. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {art ? <img src={art} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <><ImageSquare size={26} aria-hidden /> Choose an image</>}
              {art && <span className="absolute inset-x-0 bottom-0 bg-black/75 py-2 text-center text-sm text-white">Replace</span>}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="sr-only" />
            </span>
          </label>
        )}
      </div>

      <div className="min-w-0 space-y-7">
        {!editing ? (
          <Choice label="What is it?" options={KIND_LIST.map((k) => ({ value: k, label: KINDS[k].one }))} value={kind}
            onChange={(k) => put({ kind: k as Kind, status: KINDS[k as Kind].statuses[state === "left" ? "done" : state] })} capital />
        ) : screen && (
          <Choice label="Kind" options={[{ value: "film", label: "Film" }, { value: "show", label: "Show" }]} value={kind} onChange={(k) => put({ kind: k as Kind })} />
        )}

        <div>
          {text("title", "Title", { autoFocus: !editing, required: true, maxLength: 300, className: "field !text-lg" })}
          {!editing && <AlreadyHere title={v.title} />}
        </div>

        <Choice label="Status" value={v.status} onChange={setStatus}
          options={[...Object.values(info.statuses).map((s) => ({ value: s, label: s })), ...(kind === "game" ? [{ value: "", label: "Just played" }] : [])]} />

        {state !== "next" && <RatingSlider value={v.rating} onChange={(rating) => put({ rating })} label="Your rating" />}

        <div className="grid gap-5 sm:grid-cols-2">
          {(state === "done" || state === "left") && (
            <div>
              {text("day", state === "left" ? "Stopped on" : info.finishedOn, { type: "date", max: nowDay() })}
              <p className="label mt-1.5">Leave it empty if you do not remember.</p>
            </div>
          )}
          {screen && state !== "next" && (
            <label className="flex min-h-11 items-center gap-3 sm:mt-7 sm:self-start">
              <input type="checkbox" checked={v.inCinema} onChange={(e) => put({ inCinema: e.target.checked })} className="h-5 w-5 accent-[var(--accent)]" />
              Seen in a cinema
            </label>
          )}
          {kind === "game" && state !== "next" && text("hours", "Hours played", { type: "number", min: 0, step: "any", inputMode: "decimal" })}
          {kind === "game" && text("platform", "Played on", { placeholder: known.platforms[0] ?? "PS5, PC, Switch", list: "platforms" })}
          {kind === "book" && state === "now" && text("page", "Page reached", { type: "number", min: 0, inputMode: "numeric" })}
          {kind === "book" && text("pages", "Pages in all", { type: "number", min: 1, inputMode: "numeric" })}
          {kind === "article" && <div className="sm:col-span-2">{text("url", "Link", { type: "url", placeholder: "https://" })}</div>}
          {kind === "article" && text("site", "Published by")}
          {kind === "article" && text("publishedOn", "Published on", { type: "date" })}
          {kind !== "article" && text("year", kind === "book" ? "First published" : "Released", { type: "number", inputMode: "numeric", placeholder: "Year" })}
          {(screen || kind === "game") && text("series", "Series", { list: "series" })}
        </div>
        <datalist id="platforms">{known.platforms.map((p) => <option key={p} value={p} />)}</datalist>
        <datalist id="series">{(screen ? known.series.screen : known.series.game).map((p) => <option key={p} value={p} />)}</datalist>

        <TagInput label={kind === "game" ? "Developers" : `${info.by}s`} values={v.makers} onChange={(makers) => put({ makers })}
          suggestions={screen ? known.directors : kind === "game" ? known.companies : known.authors} placeholder="Type a name, then Enter" />
        {kind === "game" && <TagInput label="Publishers" values={v.publishers} onChange={(publishers) => put({ publishers })} suggestions={known.companies} />}
        <TagInput label="Genres" values={v.genres} onChange={(genres) => put({ genres })} suggestions={known.genres[kind]} />
        {screen && <TagInput label="Cast" values={v.cast} onChange={(cast) => put({ cast })} suggestions={known.actors} hint="Add “as” to give the part: Anne Hathaway as Brand" />}

        {!screen && (
          <label className="block">
            <span className="label mb-1.5 block">What it is about</span>
            <textarea value={v.summary} onChange={(e) => put({ summary: e.target.value })} rows={3} className="field resize-y" />
          </label>
        )}
        <label className="block">
          <span className="label mb-1.5 block">Your notes</span>
          <textarea value={v.notes} onChange={(e) => put({ notes: e.target.value })} rows={kind === "book" ? 12 : 6} placeholder={NOTE_HINT[kind]} className="field words resize-y !text-[1.0625rem]" />
        </label>

        {error && <p role="alert" className="text-danger">{error}</p>}
        <div className="sticky bottom-14 -mx-4 flex items-center gap-2 bg-bg/95 px-4 py-3 backdrop-blur sm:mx-0 sm:px-0 lg:bottom-0">
          <button type="submit" disabled={busy} className="btn btn-primary min-h-11 px-5">{busy ? "Saving" : editing ? "Save changes" : `Add ${info.one}`}</button>
          <button type="button" onClick={() => router.back()} className="btn btn-plain min-h-11">Cancel</button>
          {editing && <DeleteEntry kind={initial.kind} slug={slug!} title={initial.title} />}
        </div>
      </div>
    </form>
  );
}

function Choice({ label, options, value, onChange, capital }: {
  label: string; options: { value: string; label: string }[]; value: string; onChange: (v: string) => void; capital?: boolean;
}) {
  return (
    <div role="group" aria-label={label}>
      <p className="label mb-2">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} className={`chip min-h-10 px-4 text-sm ${capital ? "capitalize" : ""}`}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

/** Catches adding the same thing twice, before it is typed out in full. */
function AlreadyHere({ title }: { title: string }) {
  const [hits, setHits] = useState<HitGroup["hits"]>([]);
  const q = title.trim();
  useEffect(() => {
    if (q.length < 3) { setHits([]); return; }
    const stop = new AbortController();
    const t = window.setTimeout(async () => {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: stop.signal }).catch(() => null);
      const groups: HitGroup[] = res?.ok ? (await res.json()).groups : [];
      setHits(groups.find((g) => g.title === "In the archive")?.hits.filter((h) => h.title.toLowerCase().startsWith(q.toLowerCase())).slice(0, 3) ?? []);
    }, 250);
    return () => { stop.abort(); window.clearTimeout(t); };
  }, [q]);
  if (!hits.length) return null;
  return (
    <p role="status" className="meta mt-2">
      Already here: {hits.map((h, i) => <span key={h.key}>{i > 0 && ", "}<Link href={h.href} className="link text-text">{h.title}</Link> ({h.detail})</span>)}
    </p>
  );
}

function DeleteEntry({ kind, slug, title }: { kind: Kind; slug: string; title: string }) {
  const router = useRouter();
  const { say } = useShell();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function remove() {
    try {
      await send(apiOf({ kind, slug }), "DELETE");
      say(`${title} deleted`);
      router.push("/library");
      router.refresh();
    } catch (e) { setError(messageOf(e)); }
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-plain ml-auto min-h-11 !text-danger">Delete</button>
      <Dialog open={open} onClose={() => setOpen(false)} label={`Delete ${title}`} className="w-[calc(100%-2rem)] max-w-md">
        <div className="p-6">
          <h2 className="title-section">Delete {title}?</h2>
          <p className="mt-2 text-dim">Its rating, notes, lines{isScreen(kind) ? ", viewings and photos" : ""} go with it. This cannot be undone.</p>
          {error && <p role="alert" className="mt-3 text-danger">{error}</p>}
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn btn-plain">Keep it</button>
            <button type="button" onClick={remove} className="btn bg-danger !text-black">Delete</button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
