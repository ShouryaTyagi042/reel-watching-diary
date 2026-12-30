/** Filtering and sorting the archive from a query string. */
import { slugify } from "./import-format";
import { isScreen, type Item, type Kind, type State } from "./kinds";
import { byRating, byRecent } from "./items";
import { yearOf } from "./format";

export const TYPES = {
  screen: { label: "Films and shows", kinds: ["film", "show"] },
  films: { label: "Films", kinds: ["film"] },
  shows: { label: "Shows", kinds: ["show"] },
  books: { label: "Books", kinds: ["book"] },
  games: { label: "Games", kinds: ["game"] },
  articles: { label: "Articles", kinds: ["article"] },
} as const satisfies Record<string, { label: string; kinds: Kind[] }>;
export type TypeKey = keyof typeof TYPES;

export const STATES: Record<State, string> = { done: "Finished", now: "In progress", left: "Abandoned", next: "Saved for later" };

export const SORTS: Record<string, { label: string; cmp: (a: Item, b: Item) => number }> = {
  recent: { label: "Recently updated", cmp: byRecent },
  date: { label: "Date watched, read or played", cmp: (a, b) => (b.date ?? "").localeCompare(a.date ?? "") || byRecent(a, b) },
  rating: { label: "Highest rated", cmp: byRating },
  newest: { label: "Newest release", cmp: (a, b) => (b.year ?? -9999) - (a.year ?? -9999) || a.title.localeCompare(b.title) },
  oldest: { label: "Oldest release", cmp: (a, b) => (a.year ?? 9999) - (b.year ?? 9999) || a.title.localeCompare(b.title) },
  title: { label: "Title", cmp: (a, b) => sortTitle(a).localeCompare(sortTitle(b)) },
};
const sortTitle = (i: Item) => i.title.replace(/^(the|a|an)\s+/i, "");

export interface LibraryQuery {
  type: TypeKey | null;
  state: State | null;
  q: string;
  genre: string | null;
  by: string | null;
  minRating: number | null;
  from: number | null;
  to: number | null;
  logYear: number | null;
  cinema: boolean;
  sort: string;
}

/** Addresses from before the library held more than films keep working. */
const OLD_STATUS: Record<string, State> = { Watched: "done", Watching: "now", "To Watch": "next" };
const OLD_FORMAT: Record<string, TypeKey> = { Movie: "films", "TV Show": "shows" };

const int = (v: string | undefined) => (v && /^-?\d+$/.test(v) ? Number(v) : null);

export function readLibraryQuery(sp: Record<string, string>): LibraryQuery {
  const type = sp.type ?? OLD_FORMAT[sp.format ?? ""];
  const state = sp.state ?? OLD_STATUS[sp.status ?? ""];
  return {
    type: type && Object.hasOwn(TYPES, type) ? (type as TypeKey) : null,
    state: state && Object.hasOwn(STATES, state) ? (state as State) : null,
    q: sp.q ?? "", genre: sp.genre ?? null, by: sp.by ?? sp.director ?? null,
    minRating: int(sp.minRating), from: int(sp.releaseFrom), to: int(sp.releaseTo), logYear: int(sp.logYear),
    cinema: ["1", "true", "yes"].includes(sp.cinema ?? ""),
    sort: Object.hasOwn(SORTS, sp.sort ?? "") ? sp.sort : "recent",
  };
}

const fold = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function matches(i: Item, q: string): boolean {
  if (!q) return true;
  const hay = fold([i.title, i.series ?? "", ...i.by.map((r) => r.name), i.platform ?? "", i.site ?? ""].join(" "));
  return fold(q).split(/\s+/).every((w) => hay.includes(w));
}

/** Every word typed starts or sits inside the name, accents aside. */
export const matchesName = (name: string, q: string) => fold(q).split(/\s+/).every((w) => fold(name).includes(w));

export function applyLibraryQuery(items: Item[], f: LibraryQuery): Item[] {
  const kinds = f.type ? (TYPES[f.type].kinds as readonly Kind[]) : null;
  return items.filter((i) =>
    (!kinds || kinds.includes(i.kind))
    // Things saved for later are not in the collection yet, unless asked for or searched for.
    && (f.state ? i.state === f.state : i.state !== "next" || !!f.q)
    && matches(i, f.q)
    && (!f.genre || i.genres.some((g) => g.slug === f.genre))
    && (!f.by || i.by.some((r) => r.slug === slugify(f.by!)))
    && (f.minRating === null || (i.rating ?? 0) >= f.minRating)
    && (f.from === null || (i.year !== null && i.year >= f.from))
    && (f.to === null || (i.year !== null && i.year <= f.to))
    && (f.logYear === null || yearOf(i.date) === f.logYear)
    && (!f.cinema || (isScreen(i.kind) && !!i.inCinema)),
  ).sort(SORTS[f.sort].cmp);
}
