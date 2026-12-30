"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Heart, PencilSimple, Plus, X } from "@phosphor-icons/react";
import { Dialog } from "./Dialog";
import { useShell } from "./Shell";
import { messageOf, send } from "@/lib/send";
import type { Line } from "@/lib/queries";

type Shown = Pick<Line, "id" | "text" | "saidBy" | "note" | "favorite">;

/** Lines, set as the words they are. The owner can correct, favour or remove each. */
export function Lines({ lines, people = [] }: { lines: Shown[]; /** Whose pages a speaker's name can link to. */ people?: { name: string; slug: string }[] }) {
  return (
    <ul className="space-y-8">
      {lines.map((l) => <LineItem key={l.id} line={l} slug={people.find((p) => p.name === l.saidBy)?.slug} />)}
    </ul>
  );
}

function LineItem({ line: l, slug }: { line: Shown; slug?: string }) {
  const { admin } = useShell();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [favorite, setFavorite] = useState(l.favorite);

  async function favour() {
    setFavorite(!favorite);
    try { await send(`/api/quotes/${l.id}`, "PATCH", { favorite: !favorite }); router.refresh(); }
    catch { setFavorite(favorite); }
  }

  return (
    <li id={l.id} className="group/line scroll-mt-28 rounded-control target:bg-accent-quiet target:p-4">
      <figure>
        <blockquote className="words max-w-[40ch] whitespace-pre-line text-[1.375rem] leading-[1.35] sm:text-[1.5rem]">“{l.text}”</blockquote>
        <figcaption className="mt-2 flex min-h-9 flex-wrap items-center gap-x-3">
          {l.saidBy && <span className="meta">{slug ? <Link href={`/people/${slug}`} className="link">{l.saidBy}</Link> : l.saidBy}</span>}
          {!admin && favorite && <Heart size={14} weight="fill" className="text-accent" aria-label="A favourite" />}
          {admin && (
            <span className="flex">
              <button type="button" onClick={favour} aria-pressed={favorite} aria-label="Favourite" className="btn-icon h-9 w-9"><Heart size={16} weight={favorite ? "fill" : "regular"} className={favorite ? "text-accent" : ""} /></button>
              <button type="button" onClick={() => setEditing(true)} aria-label="Edit this line" className="btn-icon h-9 w-9"><PencilSimple size={16} /></button>
            </span>
          )}
        </figcaption>
        {l.note && <p className="meta max-w-[56ch]">{l.note}</p>}
      </figure>
      {admin && <LineDialog open={editing} onClose={() => setEditing(false)} line={l} />}
    </li>
  );
}

/** Keep a line. On an entry's page the source is known; elsewhere it is chosen. */
export function AddLine({ source, sources, className = "btn" }: {
  source?: { kind: string; slug: string }; sources?: { kind: string; slug: string; title: string }[]; className?: string;
}) {
  const { admin } = useShell();
  const [open, setOpen] = useState(false);
  if (!admin) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}><Plus size={15} weight="bold" aria-hidden /> Add a line</button>
      <LineDialog open={open} onClose={() => setOpen(false)} source={source} sources={sources} />
    </>
  );
}

function LineDialog({ open, onClose, line, source, sources }: {
  open: boolean; onClose: () => void; line?: Shown; source?: { kind: string; slug: string }; sources?: { kind: string; slug: string; title: string }[];
}) {
  return (
    <Dialog open={open} onClose={onClose} label={line ? "Edit line" : "Add a line"} className="sheet w-full max-w-lg">
      <LineForm line={line} source={source} sources={sources} onClose={onClose} />
    </Dialog>
  );
}

function LineForm({ line, source, sources, onClose }: Omit<Parameters<typeof LineDialog>[0], "open">) {
  const router = useRouter();
  const { say } = useShell();
  const [text, setText] = useState(line?.text ?? "");
  const [saidBy, setSaidBy] = useState(line?.saidBy ?? "");
  const [note, setNote] = useState(line?.note ?? "");
  const [from, setFrom] = useState("");
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    setError(null);
    try { await work(); say(done); onClose(); router.refresh(); }
    catch (e) { setError(messageOf(e)); setBusy(false); }
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    const body = { text, saidBy: saidBy || null, note: note || null };
    if (line) return run(() => send(`/api/quotes/${line.id}`, "PATCH", body), "Line saved");
    const chosen = source ?? sources?.find((s) => `${s.title} (${s.kind})` === from);
    if (from && !chosen) { setError("Choose where it is from out of the list, or leave that empty."); return; }
    return run(() => send("/api/quotes", "POST", { ...body, source: chosen && { kind: chosen.kind, slug: chosen.slug } }), "Line added");
  }

  return (
    <form onSubmit={save} className="space-y-4 p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="title-section">{line ? "Edit line" : "Add a line"}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="btn-icon -mr-2"><X size={17} /></button>
      </div>
      <label className="block">
        <span className="label mb-1.5 block">The line</span>
        <textarea autoFocus required value={text} onChange={(e) => setText(e.target.value)} rows={4} className="field words resize-y !text-xl" />
      </label>
      {sources && !line && (
        <label className="block">
          <span className="label mb-1.5 block">From</span>
          <input list="line-sources" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Something in the archive" className="field" />
          <datalist id="line-sources">{sources.map((s) => <option key={`${s.kind}/${s.slug}`} value={`${s.title} (${s.kind})`} />)}</datalist>
        </label>
      )}
      <label className="block"><span className="label mb-1.5 block">Who said it</span><input value={saidBy} onChange={(e) => setSaidBy(e.target.value)} className="field" /></label>
      <label className="block"><span className="label mb-1.5 block">Why it stayed with you</span><input value={note} onChange={(e) => setNote(e.target.value)} className="field" /></label>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex justify-end gap-2 pt-1">
        {line && (
          <button type="button" disabled={busy} onClick={() => (sure ? run(() => send(`/api/quotes/${line.id}`, "DELETE"), "Line removed") : setSure(true))} className="btn btn-plain mr-auto !text-danger">
            {sure ? "Press again to remove" : "Remove"}
          </button>
        )}
        <button type="button" onClick={onClose} className="btn btn-plain">Cancel</button>
        <button type="submit" disabled={busy || !text.trim()} className="btn btn-primary">{busy ? "Saving" : "Save"}</button>
      </div>
    </form>
  );
}
