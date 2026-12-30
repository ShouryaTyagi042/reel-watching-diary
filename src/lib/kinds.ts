/**
 * What the archive holds, and the words each kind of thing uses.
 *
 * Films, books, games and articles keep their own tables and their own
 * vocabulary: a book is "Finished", a game "Completed", a film "Watched".
 * Everything that spans them (the diary, the library, search, genres) works on
 * the shared `state` instead. This file is the only place the two are mapped.
 *
 * No server imports: client components use it too.
 */

export type Kind = "film" | "show" | "book" | "game" | "article";

/** done: finished with. now: in progress. next: saved for later. left: given up on. */
export type State = "done" | "now" | "next" | "left";

export interface Ref {
  name: string;
  slug: string;
}

/** One thing in the archive, whatever it is. */
export interface Item {
  id: string;
  kind: Kind;
  slug: string;
  title: string;
  year: number | null;
  /** The kind's own word for it, e.g. "Watching". NULL when not recorded. */
  status: string | null;
  state: State;
  rating: number | null;
  cover: string | null;
  /** Directors, authors or developers. */
  by: Ref[];
  genres: Ref[];
  /** The day this belongs to in the diary: when it happened if known, else when it was logged. */
  date: string | null;
  /** True when `date` is when it happened, false when it is only when it was logged. */
  dated: boolean;
  /** Last edited, or logged if never edited. What "recent" sorts by. */
  touched: string | null;
  series: string | null;
  /** The owner's own words on it, if any. Only the opening, for listings. */
  excerpt: string | null;
  // Films and shows
  inCinema?: boolean;
  venue?: Ref | null;
  // Games
  hours?: number | null;
  platform?: string | null;
  // Books
  page?: number | null;
  pages?: number | null;
  // Articles
  url?: string | null;
  site?: string | null;
  publishedOn?: string | null;
  summary?: string | null;
}

interface KindInfo {
  one: string;
  many: string;
  base: string;
  /** Status values in the order a form should offer them. */
  statuses: Record<Exclude<State, "left">, string> & { left?: string };
  /** What the maker is called. */
  by: string;
  finishedOn: string;
}

const SCREEN = {
  base: "/movies",
  statuses: { done: "Watched", now: "Watching", next: "To Watch" },
  by: "Director",
  finishedOn: "Watched on",
};

export const KINDS: Record<Kind, KindInfo> = {
  film: { one: "film", many: "films", ...SCREEN },
  show: { one: "show", many: "shows", ...SCREEN },
  book: {
    one: "book", many: "books", base: "/books", by: "Author", finishedOn: "Finished on",
    statuses: { done: "Finished", now: "Reading", next: "To Read" },
  },
  game: {
    one: "game", many: "games", base: "/games", by: "Developer", finishedOn: "Finished on",
    statuses: { done: "Completed", now: "Playing", next: "To Play", left: "Abandoned" },
  },
  article: {
    one: "article", many: "articles", base: "/articles", by: "Author", finishedOn: "Finished on",
    statuses: { done: "Finished", now: "Reading", next: "To Read" },
  },
};

export const isScreen = (k: Kind) => k === "film" || k === "show";

export const hrefOf = (i: { kind: Kind; slug: string }) => `${KINDS[i.kind].base}/${i.slug}`;

/** Where edits to an item are sent. */
export const apiOf = (i: { kind: Kind; slug: string }) =>
  isScreen(i.kind) ? `/api/movies/${i.slug}` : `/api/shelf/${KINDS[i.kind].many}/${i.slug}`;

/** A status with no value is a thing engaged with but never closed: a sports game, say. */
export function stateOf(kind: Kind, status: string | null): State {
  const s = KINDS[kind].statuses;
  if (status === s.now) return "now";
  if (status === s.next) return "next";
  if (s.left && status === s.left) return "left";
  return "done";
}

/** What to call an item's status. Games left without one were simply played. */
export const statusText = (i: Pick<Item, "kind" | "status">) =>
  i.status ?? (i.kind === "game" ? "Played" : KINDS[i.kind].statuses.done);

/** "Watched", "Finished", "Played": the verb for a dated event. */
export function verbOf(i: Pick<Item, "kind" | "state">): string {
  if (isScreen(i.kind)) return i.state === "now" ? "Watching" : "Watched";
  if (i.kind === "game") return i.state === "now" ? "Playing" : i.state === "left" ? "Gave up on" : "Played";
  return i.state === "now" ? "Reading" : i.state === "left" ? "Gave up on" : "Read";
}

export const countOf = (n: number, kind: Kind) => `${n} ${n === 1 ? KINDS[kind].one : KINDS[kind].many}`;

export function hoursText(h: number | null | undefined): string | null {
  if (h === null || h === undefined) return null;
  const n = Number.isInteger(h) ? `${h}` : h.toFixed(1);
  return `${n} ${h === 1 ? "hour" : "hours"}`;
}

/** The line under a title in a listing: who made it, and when it came out. */
export function creditLine(i: Item): string {
  const by = i.by.slice(0, 2).map((r) => r.name).join(", ") || i.site || "";
  const year = i.year ? String(i.year) : "";
  return [by, year].filter(Boolean).join(", ");
}

/** What the logging dialog needs to know about an item. */
export type LogTarget = Pick<Item, "kind" | "slug" | "title" | "cover" | "status" | "rating" | "date" | "dated" | "inCinema" | "hours" | "page" | "pages">
  & { noted: boolean };

export const logTarget = (i: Item): LogTarget => ({
  kind: i.kind, slug: i.slug, title: i.title, cover: i.cover, status: i.status, rating: i.rating,
  date: i.date, dated: i.dated, inCinema: i.inCinema, hours: i.hours, page: i.page, pages: i.pages, noted: !!i.excerpt,
});
