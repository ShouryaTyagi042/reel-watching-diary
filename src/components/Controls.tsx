"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { FunnelSimple, MagnifyingGlass, X } from "@phosphor-icons/react";
import { Dialog } from "./Dialog";

/** Change part of the address. Any change of filter starts again from page one. */
function useParams() {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  return {
    params, pending,
    set(change: Record<string, string | null>) {
      const next = new URLSearchParams(params);
      next.delete("page");
      for (const [k, v] of Object.entries(change)) if (v) next.set(k, v); else next.delete(k);
      const qs = next.toString();
      start(() => router.replace(qs ? `${path}?${qs}` : path, { scroll: false }));
    },
  };
}

/** A search box that filters the page it is on, as you type. */
export function FilterSearch({ label, className = "" }: { label: string; className?: string }) {
  const { params, set, pending } = useParams();
  const current = params.get("q") ?? "";
  const [value, setValue] = useState(current);
  const timer = useRef<number>(undefined);
  const sent = useRef(current);

  // Follow the address when something else changed it: the back button, or "clear".
  useEffect(() => { if (current !== sent.current) { sent.current = current; setValue(current); } }, [current]);

  function change(v: string) {
    setValue(v);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { sent.current = v.trim(); set({ q: v.trim() || null }); }, 200);
  }

  return (
    <div className={`relative min-w-0 flex-1 ${className}`} aria-busy={pending}>
      <MagnifyingGlass size={17} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
      <input type="search" aria-label={label} placeholder={label} value={value} onChange={(e) => change(e.target.value)} className="field !pl-10 !pr-10" />
      {value && (
        <button type="button" onClick={() => change("")} aria-label="Clear search" className="btn-icon absolute right-0.5 top-1/2 -translate-y-1/2"><X size={15} /></button>
      )}
    </div>
  );
}

export interface Option { value: string; label: string }

export function ParamSelect({ name, label, options, fallback = "", className = "" }: {
  name: string; label: string; options: Option[]; /** The value that means "not set". */ fallback?: string; className?: string;
}) {
  const { params, set } = useParams();
  return (
    <label className={`block ${className}`}>
      <span className="sr-only">{label}</span>
      <select value={params.get(name) ?? fallback} onChange={(e) => set({ [name]: e.target.value === fallback ? null : e.target.value })} className="field">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

export interface FilterOptions { genres: Option[]; by: Option[]; years: Option[]; release: [number, number] | null; cinema: boolean }

/** The finer filters, out of the way until wanted. */
export function FilterPanel({ options, active }: { options: FilterOptions; active: number }) {
  const { params, set } = useParams();
  const [open, setOpen] = useState(false);
  const value = (k: string, old?: string) => params.get(k) ?? (old ? params.get(old) : null) ?? "";
  const select = (name: string, label: string, list: Option[], any: string, old?: string) => (
    <label className="block">
      <span className="label mb-1.5 block">{label}</span>
      <select value={value(name, old)} onChange={(e) => set({ [name]: e.target.value || null, ...(old && { [old]: null }) })} className="field">
        <option value="">{any}</option>
        {list.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
  const year = (name: string, label: string, hint: string) => (
    <label className="block">
      <span className="label mb-1.5 block">{label}</span>
      <input key={value(name)} type="number" inputMode="numeric" defaultValue={value(name)} placeholder={hint}
        onBlur={(e) => e.target.value !== value(name) && set({ [name]: e.target.value || null })}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} className="field" />
    </label>
  );

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="btn min-h-11 bg-surface">
        <FunnelSimple size={16} aria-hidden /> <span className="max-sm:sr-only">Filters</span>
        {active > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-xs text-on-accent">{active}</span>}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Filters" className="sheet w-full max-w-lg">
        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="title-section">Filters</h2>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="btn-icon -mr-2"><X size={17} /></button>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {select("genre", "Genre", options.genres, "Any genre")}
            {select("by", "Made by", options.by, "Anyone", "director")}
            {select("minRating", "Rated at least", [9, 8, 7, 6, 5].map((n) => ({ value: `${n}`, label: `${n} out of 10` })), "Any rating")}
            {select("logYear", "In the diary for", options.years, "Any year")}
            {options.release && year("releaseFrom", "Released from", `${options.release[0]}`)}
            {options.release && year("releaseTo", "Released up to", `${options.release[1]}`)}
            {options.cinema && (
              <label className="flex min-h-11 items-center gap-3 sm:col-span-2">
                <input type="checkbox" checked={!!value("cinema")} onChange={(e) => set({ cinema: e.target.checked ? "1" : null })} className="h-5 w-5 accent-[var(--accent)]" />
                Seen in a cinema
              </label>
            )}
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" className="btn btn-plain" onClick={() => set({ genre: null, by: null, director: null, minRating: null, logYear: null, releaseFrom: null, releaseTo: null, cinema: null })}>Clear all</button>
            <button type="button" className="btn btn-primary" onClick={() => setOpen(false)}>Done</button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
