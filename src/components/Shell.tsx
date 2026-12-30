"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Check } from "@phosphor-icons/react";
import { LogDialog } from "./LogDialog";
import { SearchDialog } from "./SearchDialog";
import type { KnownVenue } from "./CinemaPicker";
import type { LogTarget } from "@/lib/kinds";

interface Shell {
  admin: boolean;
  search: () => void;
  /** Open the logging dialog for something already in the archive. */
  log: (target: LogTarget, again?: boolean) => void;
  /** Say, briefly, that something worked. */
  say: (message: string) => void;
}

const Context = createContext<Shell>({ admin: false, search() {}, log() {}, say() {} });
export const useShell = () => useContext(Context);

/** What every page can reach: search, logging, and a word of confirmation. */
export function ShellProvider({ admin, venues, children }: { admin: boolean; venues: KnownVenue[]; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [searching, setSearching] = useState(false);
  const [logging, setLogging] = useState<{ target: LogTarget; again: boolean } | null>(null);
  const [message, setMessage] = useState<{ text: string; key: number } | null>(null);

  const say = useCallback((text: string) => setMessage({ text, key: Date.now() }), []);
  const shell = useMemo<Shell>(() => ({
    admin, say,
    search: () => setSearching(true),
    log: (target, again = false) => setLogging({ target, again }),
  }), [admin, say]);

  useEffect(() => {
    if (!message) return;
    const t = window.setTimeout(() => setMessage(null), 4000);
    return () => window.clearTimeout(t);
  }, [message]);

  useEffect(() => { setSearching(false); setLogging(null); }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearching((v) => !v);
        return;
      }
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "/") { e.preventDefault(); setSearching(true); }
      if (e.key === "n" && admin) router.push("/add");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [admin, router]);

  return (
    <Context.Provider value={shell}>
      {children}
      <SearchDialog open={searching} onClose={() => setSearching(false)} admin={admin} />
      {admin && <LogDialog job={logging} venues={venues} onClose={() => setLogging(null)} say={say} />}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 lg:bottom-8">
        {message && (
          <p key={message.key} className="flex animate-[arrive_180ms_ease-out] items-center gap-2.5 rounded-full bg-text px-4 py-2.5 text-sm font-medium text-bg shadow-[var(--lift)]">
            <Check size={15} weight="bold" aria-hidden /> {message.text}
          </p>
        )}
      </div>
    </Context.Provider>
  );
}
