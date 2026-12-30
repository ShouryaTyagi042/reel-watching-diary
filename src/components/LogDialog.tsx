"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { X } from "@phosphor-icons/react";
import { Cover } from "./Cover";
import { Dialog } from "./Dialog";
import { RatingSlider } from "./RatingSlider";
import { dayOf } from "@/lib/format";
import { apiOf, isScreen, KINDS, stateOf, type LogTarget, type State } from "@/lib/kinds";
import { messageOf, send } from "@/lib/send";
import type { KnownVenue } from "./CinemaPicker";

/**
 * Logging, without leaving the page: where it stands, what it was worth, and when.
 *
 * Only what is changed is sent. A note is offered only when there is not one
 * already, because this dialog cannot show what it would be replacing.
 */
export function LogDialog({ job, venues, onClose, say }: {
  job: { target: LogTarget; again: boolean } | null;
  venues: KnownVenue[];
  onClose: () => void;
  say: (m: string) => void;
}) {
  return (
    <Dialog open={!!job} onClose={onClose} label={job ? `Log ${job.target.title}` : "Log"} className="sheet w-full max-w-md">
      {job && <LogForm key={job.target.slug} {...job} venues={venues} onClose={onClose} say={say} />}
    </Dialog>
  );
}

const nowDay = () => dayOf(new Date().toISOString())!;

function LogForm({ target: t, again, venues, onClose, say }: {
  target: LogTarget; again: boolean; venues: KnownVenue[]; onClose: () => void; say: (m: string) => void;
}) {
  const router = useRouter();
  const { statuses, finishedOn } = KINDS[t.kind];
  const screen = isScreen(t.kind);
  const was = stateOf(t.kind, t.status);
  // Opened on something not finished, the likely reason is that it now is.
  const [status, setStatus] = useState<string>(was === "next" ? statuses.done : t.status ?? "");
  const [rating, setRating] = useState(t.rating === null ? "" : `${t.rating}`);
  const [day, setDay] = useState(again || was === "next" || was === "now" ? nowDay() : t.dated ? t.date ?? "" : "");
  const [cinema, setCinema] = useState(false);
  const [venue, setVenue] = useState("");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState(`${(t.kind === "game" ? t.hours : t.page) ?? ""}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const state: State = stateOf(t.kind, status || null);
  const done = state === "done" || state === "left";
  const counts = t.kind === "game" ? state !== "next" : t.kind === "book" && state === "now";

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (again) {
        await send(`/api/movies/${t.slug}/rewatches`, "POST", { watchedOn: day, inCinema: cinema, venueId: venue || null, note: note || null });
        say(`${t.title}, watched again`);
      } else {
        const body: Record<string, unknown> = {};
        if (status !== (t.status ?? "")) body.status = status || null;
        if (rating !== (t.rating === null ? "" : `${t.rating}`) && state !== "next") body.rating = rating || null;
        if (done && day !== (t.dated ? t.date ?? "" : "")) body[screen ? "watchedOn" : "finishedOn"] = day || null;
        // Finished on a day nobody remembers: say so, or the server assumes today.
        if (done && !day && body.status) body[screen ? "watchedOn" : "finishedOn"] = null;
        if (note.trim()) body.notes = note;
        if (counts && t.kind === "game" && amount !== `${t.hours ?? ""}`) body.hours = amount || null;
        if (counts && t.kind === "book" && amount !== `${t.page ?? ""}`) body.currentPage = amount || null;
        if (screen && cinema) body.watchedInTheatre = true;
        if (Object.keys(body).length) await send(apiOf(t), "PATCH", body);
        if (screen && cinema && venue) await send(`/api/movies/${t.slug}/cinema`, "PATCH", { venueId: venue });
        say(`${t.title} saved`);
      }
      onClose();
      router.refresh();
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="p-5 sm:p-6">
      <div className="flex items-start gap-4">
        {t.kind !== "article" && <Cover title={t.title} src={t.cover} kind={t.kind} sizes="56px" className="w-14 shrink-0" />}
        <div className="min-w-0 flex-1">
          <h2 className="title-section [overflow-wrap:anywhere]">{t.title}</h2>
          <p className="meta mt-1">{again ? "Watched again" : was === "next" ? "How was it?" : "Update your entry"}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="btn-icon -mr-2 -mt-2"><X size={17} /></button>
      </div>

      {!again && (
        <div role="group" aria-label="Status" className="mt-5 flex flex-wrap gap-2">
          {Object.values(statuses).map((s) => (
            <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)} className="chip !bg-surface-2 aria-pressed:!bg-text">{s}</button>
          ))}
        </div>
      )}

      {!again && state !== "next" && <div className="mt-6"><RatingSlider value={rating} onChange={setRating} label="Your rating" /></div>}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {(again || done) && (
          <label className="block">
            <span className="label mb-1.5 block">{again ? "Watched on" : state === "left" ? "Stopped on" : finishedOn}</span>
            <input type="date" value={day} max={nowDay()} required={again} onChange={(e) => setDay(e.target.value)} className="field" />
          </label>
        )}
        {counts && (
          <label className="block">
            <span className="label mb-1.5 block">{t.kind === "game" ? "Hours played" : `Page reached${t.pages ? `, of ${t.pages}` : ""}`}</span>
            <input type="number" inputMode="decimal" min={0} max={t.kind === "book" ? t.pages ?? undefined : undefined} step={t.kind === "game" ? "any" : 1}
              value={amount} onChange={(e) => setAmount(e.target.value)} className="field" />
          </label>
        )}
        {screen && (again || (done && !t.inCinema)) && (
          <label className="flex min-h-11 items-center gap-3 sm:mt-6">
            <input type="checkbox" checked={cinema} onChange={(e) => setCinema(e.target.checked)} className="h-5 w-5 accent-[var(--accent)]" />
            Seen in a cinema
          </label>
        )}
        {cinema && venues.length > 0 && (
          <label className="block sm:col-span-2">
            <span className="label mb-1.5 block">Which cinema</span>
            <select value={venue} onChange={(e) => setVenue(e.target.value)} className="field">
              <option value="">Not sure</option>
              {venues.map((v) => <option key={v.id} value={v.id}>{v.name ?? v.label}</option>)}
            </select>
          </label>
        )}
      </div>

      {(again || !t.noted) && state !== "next" && (
        <label className="mt-4 block">
          <span className="label mb-1.5 block">Note</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="What do you want to remember about it?" className="field words resize-y" />
        </label>
      )}

      {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="btn btn-plain">Cancel</button>
        <button type="submit" disabled={busy} className="btn btn-primary">{busy ? "Saving" : "Save"}</button>
      </div>
    </form>
  );
}
