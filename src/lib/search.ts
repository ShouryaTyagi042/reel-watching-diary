/** One search over everything, for the command palette. */
import "server-only";
import { getItems, tally } from "./items";
import { getCompanies, getLines, getPeople, getVenues, roleText } from "./queries";
import { creditLine, hrefOf, statusText, type Kind } from "./kinds";
import { pluralize } from "./format";

export interface Hit {
  key: string;
  href: string;
  title: string;
  detail: string;
  image?: string | null;
  /** How the image is framed. */
  shape: "cover" | "face" | "none";
  kind?: Kind;
}
export interface HitGroup { title: string; hits: Hit[]; more: number }

const fold = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** 4: is it. 3: starts with it. 2: a word starts with it. 1: contains it. 0: no match. */
function score(text: string, q: string): number {
  const t = fold(text);
  if (t === q) return 4;
  if (t.startsWith(q)) return 3;
  if (t.split(/[^\p{L}\p{N}]+/u).some((w) => w.startsWith(q)) || t.includes(` ${q}`)) return 2;
  return t.includes(q) ? 1 : 0;
}

function rank<T>(rows: T[], q: string, text: (r: T) => string, limit: number, weight: (r: T) => number = () => 0) {
  const found = rows
    .map((r) => ({ r, n: score(text(r), q) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || weight(b.r) - weight(a.r));
  return { rows: found.slice(0, limit).map((x) => x.r), more: Math.max(0, found.length - limit) };
}

export function search(raw: string): HitGroup[] {
  const q = fold(raw.trim());
  if (!q) return [];
  const out: HitGroup[] = [];
  const add = <T>(title: string, found: { rows: T[]; more: number }, hit: (r: T) => Hit) => {
    if (found.rows.length) out.push({ title, hits: found.rows.map(hit), more: found.more });
  };

  const items = getItems();
  const itemText = (i: (typeof items)[number]) => i.title;
  // A title match beats a series match, so the two are ranked apart and joined.
  const titled = rank(items, q, itemText, 8, (i) => i.rating ?? 0);
  const seen = new Set(titled.rows.map((i) => i.id));
  const series = rank(items.filter((i) => i.series && !seen.has(i.id)), q, (i) => i.series!, 8 - titled.rows.length);
  add("In the archive", { rows: [...titled.rows, ...series.rows], more: titled.more + series.more }, (i) => ({
    key: i.id, href: hrefOf(i), title: i.title, kind: i.kind, image: i.cover, shape: "cover",
    detail: [creditLine(i), statusText(i)].filter(Boolean).join(", "),
  }));

  add("People", rank(getPeople(), q, (p) => p.name, 5, (p) => p.total), (p) => ({
    key: `p-${p.slug}`, href: `/people/${p.slug}`, title: p.name, image: p.photo, shape: "face",
    detail: roleText(p),
  }));

  add("Studios and publishers", rank(getCompanies(), q, (c) => c.name, 3), (c) => ({
    key: `c-${c.slug}`, href: `/games/companies/${c.slug}`, title: c.name, shape: "none", detail: pluralize(c.games.length, "game"),
  }));

  add("Genres", rank(tally(items, (i) => i.genres), q, (g) => g.name, 4), (g) => ({
    key: `g-${g.slug}`, href: `/genres/${g.slug}`, title: g.name, shape: "none", detail: pluralize(g.count, "entry", "entries"),
  }));

  // Never an unnamed cinema: its label is its coordinates.
  add("Cinemas", rank(getVenues().filter((v) => v.name), q, (v) => v.name!, 3), (v) => ({
    key: `v-${v.id}`, href: `/cinemas/${v.slug}`, title: v.name!, shape: "none", detail: pluralize(v.visits.length, "visit"),
  }));

  add("Lines", rank(getLines(), q, (l) => `${l.text} ${l.saidBy ?? ""}`, 4), (l) => ({
    key: `l-${l.id}`, href: `/quotes#${l.id}`, title: l.text, shape: "none",
    detail: [l.saidBy, l.source?.title].filter(Boolean).join(", "),
  }));

  return out;
}

