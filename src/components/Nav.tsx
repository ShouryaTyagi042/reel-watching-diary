"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Article, BookOpen, BookmarkSimple, CalendarDots, DotsThree, FilmSlate, GameController, House, MagnifyingGlass,
  MapPin, Plus, Quotes, SignIn, SignOut, SquaresFour, Tag, UsersThree, X, type Icon,
} from "@phosphor-icons/react";
import { Dialog } from "./Dialog";
import { useShell } from "./Shell";
import { ThemeToggle } from "./ThemeToggle";

interface Place { href: string; label: string; icon: Icon; also?: string[] }

/*
 * Grouped by what you were doing, not by table. The first three are the whole
 * archive; the rest are ways into part of it.
 */
const HOME: Place = { href: "/", label: "Home", icon: House };
const DIARY: Place = { href: "/diary", label: "Diary", icon: CalendarDots };
const LIBRARY: Place = { href: "/library", label: "Library", icon: SquaresFour };
const GROUPS: { title?: string; places: Place[] }[] = [
  { places: [HOME, DIARY, LIBRARY] },
  { title: "Watch", places: [
    { href: "/library?type=screen", label: "Films and shows", icon: FilmSlate, also: ["/movies"] },
    { href: "/watchlist", label: "Watchlist", icon: BookmarkSimple },
    { href: "/cinemas", label: "Cinemas", icon: MapPin },
  ] },
  { title: "Read", places: [
    { href: "/books", label: "Books", icon: BookOpen },
    { href: "/articles", label: "Articles", icon: Article },
  ] },
  { title: "Play", places: [{ href: "/games", label: "Games", icon: GameController }] },
  { title: "Explore", places: [
    { href: "/people", label: "People", icon: UsersThree },
    { href: "/genres", label: "Genres", icon: Tag },
    { href: "/quotes", label: "Lines", icon: Quotes },
  ] },
];

function useHere() {
  const pathname = usePathname();
  const type = useSearchParams().get("type");
  return (p: Place) => {
    if (p.href === "/") return pathname === "/";
    if (p.href.includes("?")) return (pathname === "/library" && type === "screen") || !!p.also?.some((a) => pathname.startsWith(a));
    if (p.href === "/library") return pathname === "/library" && type !== "screen";
    return pathname === p.href || pathname.startsWith(`${p.href}/`);
  };
}

async function signOut() {
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } finally {
    // A full load, not a router refresh: the session is a property of the whole
    // app, and cached router entries can otherwise still render as signed in.
    window.location.assign("/");
  }
}

function Groups() {
  const here = useHere();
  return GROUPS.map((g, i) => (
    <div key={g.title ?? i} className={i ? "mt-5" : ""}>
      {g.title && <p className="label px-3 pb-1">{g.title}</p>}
      <ul>
        {g.places.map((p) => {
          const on = here(p);
          return (
            <li key={p.href}>
              <Link
                href={p.href}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-control px-3 transition-colors lg:min-h-9 lg:text-sm ${
                  on ? "bg-surface-2 font-medium text-text" : "text-dim hover:bg-surface-2/60 hover:text-text"
                }`}
              >
                <p.icon size={18} weight={on ? "fill" : "regular"} aria-hidden className={on ? "text-accent" : ""} />
                {p.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  ));
}

/** The ends of the navigation: who you are here as, and how it is lit. */
function Account({ admin }: { admin: boolean }) {
  return (
    <div className="flex items-center justify-between">
      {admin ? (
        <button type="button" onClick={signOut} className="btn btn-plain px-3 font-normal"><SignOut size={17} aria-hidden /> Sign out</button>
      ) : (
        <Link href="/signin" className="btn btn-plain px-3 font-normal"><SignIn size={17} aria-hidden /> Sign in</Link>
      )}
      <ThemeToggle />
    </div>
  );
}

const Logo = () => (
  <Link href="/" className="display text-[1.625rem] leading-none transition-colors hover:text-accent">Reel</Link>
);

export function Sidebar() {
  const { admin, search } = useShell();
  return (
    <header className="sticky top-0 hidden h-dvh w-[15rem] shrink-0 flex-col border-r border-line lg:flex">
      <div className="px-6 pb-5 pt-7"><Logo /></div>
      <div className="space-y-1.5 px-3 pb-5">
        <button type="button" onClick={search} className="flex min-h-10 w-full items-center gap-3 rounded-control bg-surface px-3 text-sm text-dim transition-colors hover:bg-surface-2 hover:text-text">
          <MagnifyingGlass size={17} aria-hidden /> Search
          <kbd className="ml-auto font-sans text-xs text-faint" aria-hidden>⌘K</kbd>
        </button>
        {admin && <Link href="/add" className="btn btn-primary w-full justify-start px-3"><Plus size={17} weight="bold" aria-hidden /> Add entry</Link>}
      </div>
      <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto px-3 pb-4"><Groups /></nav>
      <div className="border-t border-line p-3"><Account admin={admin} /></div>
    </header>
  );
}

/** On a phone the name sits at the top and everything you press is under the thumb. */
export function MobileBar() {
  const { admin } = useShell();
  return (
    <header className="flex h-14 items-center justify-between px-4 lg:hidden">
      <Logo />
      {admin && <Link href="/add" className="btn btn-primary min-h-9 px-3"><Plus size={15} weight="bold" aria-hidden /> Add entry</Link>}
    </header>
  );
}

export function TabBar() {
  const { admin, search } = useShell();
  const here = useHere();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const tab = (on: boolean) =>
    `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs transition-colors ${on ? "text-text" : "text-dim"}`;
  const elsewhere = ![HOME, DIARY, LIBRARY].some(here);

  return (
    <>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-bg/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden">
        {[HOME, DIARY, LIBRARY].map((p) => (
          <Link key={p.href} href={p.href} aria-current={here(p) ? "page" : undefined} className={tab(here(p))}>
            <p.icon size={22} weight={here(p) ? "fill" : "regular"} aria-hidden className={here(p) ? "text-accent" : ""} />
            {p.label}
          </Link>
        ))}
        <button type="button" onClick={search} className={tab(false)}><MagnifyingGlass size={22} aria-hidden /> Search</button>
        <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className={tab(elsewhere)}>
          <DotsThree size={22} weight="bold" aria-hidden className={elsewhere ? "text-accent" : ""} /> More
        </button>
      </nav>
      <Dialog open={open} onClose={() => setOpen(false)} label="All pages" className="sheet w-full max-w-md">
        <div className="p-3">
          <div className="flex items-center justify-between pb-1 pl-3">
            <h2 className="title-section">Reel</h2>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="btn-icon h-11 w-11"><X size={19} /></button>
          </div>
          <Groups />
          <div className="mt-4 border-t border-line pt-3"><Account admin={admin} /></div>
        </div>
      </Dialog>
    </>
  );
}
