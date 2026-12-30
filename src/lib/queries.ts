/**
 * Data access for single things and for the people and places around them.
 * Anything that lists or filters the archive goes through `items.ts`.
 */
import "server-only";
import { cache } from "react";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { getItems, getVisits, inSeries, refs, type Visit } from "./items";
import { listText, pluralize } from "./format";
import type { Item, Ref } from "./kinds";

/** True when the database has been created but nothing is in it. */
export function isEmpty(): boolean {
  try {
    return (db.select({ n: sql<number>`count(*)` }).from(s.movies).get()?.n ?? 0) === 0;
  } catch {
    return true;
  }
}

/* ------------------------------------------------------------------ lines */

export interface Line {
  id: string;
  text: string;
  saidBy: string | null;
  note: string | null;
  favorite: boolean;
  createdTime: string | null;
  source: Item | null;
}

/** Every saved line with the thing it came from, newest first. */
export const getLines = cache((): Line[] => {
  const items = new Map(getItems().map((i) => [i.id, i]));
  return db.select().from(s.quotes).orderBy(desc(s.quotes.createdTime)).all().map((q) => ({
    id: q.id, text: q.text, saidBy: q.saidBy, note: q.note, favorite: q.favorite, createdTime: q.createdTime,
    source: items.get(q.movieId ?? q.bookId ?? q.gameId ?? q.articleId ?? "") ?? null,
  }));
});

const linesOf = (id: string) => getLines().filter((l) => l.source?.id === id).reverse();

/* ----------------------------------------------------------------- detail */

const itemOf = (id: string) => getItems().find((i) => i.id === id)!;

export function getMovieBySlug(slug: string) {
  const movie = db.select().from(s.movies).where(eq(s.movies.slug, slug)).get();
  if (!movie) return null;

  const cast = db
    .select({ name: s.actors.name, slug: s.actors.slug, photoPath: s.actors.photoPath, role: s.movieActors.role })
    .from(s.movieActors)
    .innerJoin(s.actors, eq(s.actors.id, s.movieActors.actorId))
    .where(eq(s.movieActors.movieId, movie.id))
    .orderBy(asc(s.movieActors.position))
    .all();

  const directors = db
    .select({ name: s.directors.name, slug: s.directors.slug, photoPath: s.directors.photoPath })
    .from(s.movieDirectors)
    .innerJoin(s.directors, eq(s.directors.id, s.movieDirectors.directorId))
    .where(eq(s.movieDirectors.movieId, movie.id))
    .all();

  const shots = db.select().from(s.movieShots)
    .where(eq(s.movieShots.movieId, movie.id)).orderBy(asc(s.movieShots.position)).all();

  const visit = db
    .select({
      visitedAt: s.cinemaVisits.visitedAt, visitedAtSource: s.cinemaVisits.visitedAtSource,
      venueId: s.cinemaVisits.venueId, venueSlug: s.venues.slug, venueLabel: s.venues.label,
      venueName: s.venues.name, lat: s.venues.lat, lng: s.venues.lng,
    })
    .from(s.cinemaVisits)
    .leftJoin(s.venues, eq(s.venues.id, s.cinemaVisits.venueId))
    .where(eq(s.cinemaVisits.movieId, movie.id))
    .get() ?? null;

  const rewatches = db
    .select({ r: s.rewatches, venueName: s.venues.name, venueSlug: s.venues.slug })
    .from(s.rewatches)
    .leftJoin(s.venues, eq(s.venues.id, s.rewatches.venueId))
    .where(eq(s.rewatches.movieId, movie.id))
    .orderBy(asc(s.rewatches.watchedOn))
    .all()
    .map(({ r, venueName, venueSlug }) => ({ ...r, venueName, venueSlug }));

  const item = itemOf(movie.id);
  return { item, movie, cast, directors, shots, visit, rewatches, lines: linesOf(movie.id), series: inSeries(item) };
}

export function getGameBySlug(slug: string) {
  const game = db.select().from(s.games).where(eq(s.games.slug, slug)).get();
  if (!game) return null;
  const item = itemOf(game.id);
  return {
    item, game, series: inSeries(item), lines: linesOf(game.id),
    developers: companiesOf(game.id, "developer"),
    publishers: companiesOf(game.id, "publisher"),
  };
}

export function getBookBySlug(slug: string) {
  const book = db.select().from(s.books).where(eq(s.books.slug, slug)).get();
  if (!book) return null;
  const item = itemOf(book.id);
  return { item, book, more: byTheSame(item), lines: linesOf(book.id) };
}

export function getArticleBySlug(slug: string) {
  const article = db.select().from(s.articles).where(eq(s.articles.slug, slug)).get();
  if (!article) return null;
  const item = itemOf(article.id);
  return { item, article, more: byTheSame(item), lines: linesOf(article.id) };
}

/** Everything else by the same people, books and articles together. */
function byTheSame(item: Item): Item[] {
  const by = new Set(item.by.map((r) => r.slug));
  return getItems().filter((i) => i.id !== item.id && i.by.some((r) => by.has(r.slug)));
}

/**
 * What to look at after this one: unrelated by series, but sharing its maker or
 * most of its genres.
 */
export function getRelated(item: Item, limit = 6): Item[] {
  const by = new Set(item.by.map((r) => r.slug));
  const genres = new Set(item.genres.map((r) => r.slug));
  return getItems()
    .filter((i) => i.id !== item.id && !(item.series && i.series === item.series))
    .map((i) => ({
      i,
      score: (i.by.some((r) => by.has(r.slug)) ? 5 : 0)
        + i.genres.filter((g) => genres.has(g.slug)).length
        + (i.kind === item.kind ? 0.5 : 0)
        + (i.rating ?? 6) / 20,
    }))
    .filter((r) => r.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.i);
}

/* ------------------------------------------------------------------ people */

export type Role = "directed" | "acted" | "wrote";

export interface Person extends Ref {
  photo: string | null;
  /** Things finished or under way, by role. */
  directed: number;
  acted: number;
  wrote: number;
  /** Distinct things, however many roles were held on each. */
  total: number;
  /** Things saved for later. */
  saved: number;
}

/** "Director and actor, 5 entries" */
export function roleText(p: Person): string {
  const roles = listText([p.directed && "director", p.wrote && "author", p.acted && "actor"].filter((r): r is string => !!r));
  const what = p.total ? pluralize(p.total, "entry", "entries") : p.saved ? `${pluralize(p.saved, "entry", "entries")} saved` : "";
  return [roles && roles[0].toUpperCase() + roles.slice(1), what].filter(Boolean).join(", ");
}

/** Every credit in the archive: who, on what, as what. */
const getCredits = cache(() => {
  const actors = db
    .select({ slug: s.actors.slug, name: s.actors.name, photo: s.actors.photoPath, id: s.movieActors.movieId, as: s.movieActors.role })
    .from(s.movieActors).innerJoin(s.actors, eq(s.actors.id, s.movieActors.actorId)).all()
    .map((r) => ({ ...r, role: "acted" as Role }));
  const directors = db
    .select({ slug: s.directors.slug, name: s.directors.name, photo: s.directors.photoPath, id: s.movieDirectors.movieId })
    .from(s.movieDirectors).innerJoin(s.directors, eq(s.directors.id, s.movieDirectors.directorId)).all()
    .map((r) => ({ ...r, as: null, role: "directed" as Role }));
  const writers = getItems()
    .filter((i) => i.kind === "book" || i.kind === "article")
    .flatMap((i) => i.by.map((a) => ({ ...a, photo: null, id: i.id, as: null, role: "wrote" as Role })));
  return [...directors, ...actors, ...writers];
});

/** Everyone credited on something in the archive, most encountered first. */
export const getPeople = cache((): Person[] => {
  const items = new Map(getItems().map((i) => [i.id, i]));
  const people = new Map<string, Person & { done: Set<string>; later: Set<string> }>();
  for (const c of getCredits()) {
    let p = people.get(c.slug);
    if (!p) {
      p = { slug: c.slug, name: c.name, photo: null, directed: 0, acted: 0, wrote: 0, total: 0, saved: 0, done: new Set(), later: new Set() };
      people.set(c.slug, p);
    }
    p.photo ??= c.photo;
    if (items.get(c.id)?.state === "next") p.later.add(c.id);
    else { p[c.role]++; p.done.add(c.id); }
  }
  return [...people.values()]
    .map(({ done, later, ...p }) => ({ ...p, total: done.size, saved: later.size }))
    .sort((a, b) => b.total - a.total || b.saved - a.saved || a.name.localeCompare(b.name));
});

export function getPersonBySlug(slug: string) {
  const person = getPeople().find((p) => p.slug === slug);
  if (!person) return uncredited(slug);

  const items = new Map(getItems().map((i) => [i.id, i]));
  const mine = getCredits().filter((c) => c.slug === slug);
  const works = (role: Role) =>
    mine.filter((c) => c.role === role)
      .map((c) => ({ item: items.get(c.id)!, as: c.as }))
      .sort((a, b) => (b.item.year ?? 0) - (a.item.year ?? 0));

  // Who else keeps turning up on the same things.
  const ids = new Set(mine.map((c) => c.id));
  const beside = new Map<string, Ref & { photo: string | null; on: Set<string> }>();
  for (const c of getCredits()) {
    if (c.slug === slug || !ids.has(c.id)) continue;
    const b = beside.get(c.slug) ?? { slug: c.slug, name: c.name, photo: null, on: new Set<string>() };
    b.photo ??= c.photo;
    b.on.add(c.id);
    beside.set(c.slug, b);
  }
  return {
    person,
    directed: works("directed"), acted: works("acted"), wrote: works("wrote"),
    alongside: [...beside.values()]
      .filter((b) => b.on.size > 1)
      .map(({ on, ...b }) => ({ ...b, shared: on.size }))
      .sort((a, b) => b.shared - a.shared || a.name.localeCompare(b.name))
      .slice(0, 8),
  };
}

/** Someone kept in the archive with nothing linked to them. Their address still answers. */
function uncredited(slug: string) {
  const row = db.select().from(s.actors).where(eq(s.actors.slug, slug)).get()
    ?? db.select().from(s.directors).where(eq(s.directors.slug, slug)).get();
  if (!row) return null;
  const person: Person = { slug, name: row.name, photo: row.photoPath, directed: 0, acted: 0, wrote: 0, total: 0, saved: 0 };
  return { person, directed: [], acted: [], wrote: [], alongside: [] };
}

/* --------------------------------------------------------------- companies */

export type CompanyRole = "developer" | "publisher";

function companiesOf(gameId: string, role: CompanyRole): Ref[] {
  return db
    .select({ name: s.companies.name, slug: s.companies.slug })
    .from(s.gameCompanies)
    .innerJoin(s.companies, eq(s.companies.id, s.gameCompanies.companyId))
    .where(and(eq(s.gameCompanies.gameId, gameId), eq(s.gameCompanies.role, role)))
    .orderBy(asc(s.companies.name))
    .all();
}

export interface Company extends Ref { developed: Item[]; published: Item[]; games: Item[]; hours: number }

/** Every studio and publisher with their games in the archive, most first. */
export const getCompanies = cache((): Company[] => {
  const items = new Map(getItems().map((i) => [i.id, i]));
  const all = new Map<string, Company>();
  const rows = db
    .select({ name: s.companies.name, slug: s.companies.slug, gameId: s.gameCompanies.gameId, role: s.gameCompanies.role })
    .from(s.gameCompanies)
    .innerJoin(s.companies, eq(s.companies.id, s.gameCompanies.companyId))
    .all();
  for (const r of rows) {
    const c = all.get(r.slug) ?? { name: r.name, slug: r.slug, developed: [], published: [], games: [], hours: 0 };
    const game = items.get(r.gameId)!;
    (r.role === "developer" ? c.developed : c.published).push(game);
    // One company can hold both roles on a game; it is still one game.
    if (!c.games.includes(game)) { c.games.push(game); c.hours += game.hours ?? 0; }
    all.set(r.slug, c);
  }
  return [...all.values()].sort((a, b) => b.games.length - a.games.length || a.name.localeCompare(b.name));
});

export const getCompanyBySlug = (slug: string) => getCompanies().find((c) => c.slug === slug) ?? null;

/* ------------------------------------------------------------------ genres */

/** Genres defined for films that nothing uses yet. */
export function getUnusedGenres(): string[] {
  const used = new Set(getItems().flatMap((i) => i.genres.map((g) => g.slug)));
  return db.select().from(s.genres).orderBy(asc(s.genres.name)).all()
    .filter((g) => !used.has(g.slug)).map((g) => g.name);
}

export const genreExists = (slug: string) =>
  db.select({ name: s.genres.name }).from(s.genres).where(eq(s.genres.slug, slug)).get()?.name ?? null;

/** What a form can suggest, so the vocabulary stays consistent rather than growing near-duplicates. */
export function getSuggestions() {
  const items = getItems();
  const names = (of: Item[], pick: (i: Item) => Ref[]) =>
    [...new Map(of.flatMap(pick).map((r) => [r.slug, r.name])).values()].sort((a, b) => a.localeCompare(b));
  const screen = items.filter((i) => i.kind === "film" || i.kind === "show");
  const of = (k: Item["kind"]) => items.filter((i) => i.kind === k);
  const filmGenres = db.select({ n: s.genres.name }).from(s.genres).orderBy(asc(s.genres.name)).all().map((r) => r.n);
  const seriesOf = (list: Item[]) => [...new Set(list.map((i) => i.series).filter((x): x is string => !!x))].sort();
  return {
    genres: { film: filmGenres, show: filmGenres, book: names(of("book"), (i) => i.genres), game: names(of("game"), (i) => i.genres), article: names(of("article"), (i) => i.genres) },
    series: { screen: seriesOf(screen), game: seriesOf(of("game")) },
    directors: db.select({ n: s.directors.name }).from(s.directors).orderBy(asc(s.directors.name)).all().map((r) => r.n),
    actors: db.select({ n: s.actors.name }).from(s.actors).orderBy(asc(s.actors.name)).all().map((r) => r.n),
    authors: names([...of("book"), ...of("article")], (i) => i.by),
    companies: getCompanies().map((c) => c.name),
    platforms: [...new Set(of("game").map((i) => i.platform).filter((x): x is string => !!x))].sort(),
  };
}
export type Suggestions = ReturnType<typeof getSuggestions>;

/* ----------------------------------------------------------------- cinemas */

export interface VenueSummary {
  id: string; slug: string; name: string | null;
  lat: number | null; lng: number | null; notes: string | null;
  visits: Visit[];
}

/** Cinemas, most visited first. Rewatches count as visits. */
export function getVenues(): VenueSummary[] {
  const visits = getVisits();
  return db.select().from(s.venues).all()
    .map((v) => ({
      id: v.id, slug: v.slug, name: v.name, lat: v.lat, lng: v.lng, notes: v.notes,
      visits: visits.filter((x) => x.venueId === v.id),
    }))
    .sort((a, b) => b.visits.length - a.visits.length || (b.visits[0]?.date ?? "").localeCompare(a.visits[0]?.date ?? ""));
}

export function getVenueBySlug(slug: string) {
  const venue = getVenues().find((v) => v.slug === slug);
  if (!venue) return null;
  const shots = db
    .select({
      id: s.movieShots.id, path: s.movieShots.path, capturedAt: s.movieShots.capturedAt,
      movieTitle: s.movies.title, movieSlug: s.movies.slug,
    })
    .from(s.movieShots)
    .innerJoin(s.movies, eq(s.movies.id, s.movieShots.movieId))
    .where(eq(s.movieShots.venueId, venue.id))
    .orderBy(asc(s.movieShots.capturedAt))
    .all();
  return { venue, shots };
}

/** Every cinema on record, for choosing one. For the owner: an unnamed one is labelled by its position. */
export function getKnownVenues() {
  const labels = new Map(db.select().from(s.venues).all().map((v) => [v.id, v.label]));
  return getVenues().map((v) => ({
    id: v.id, name: v.name, label: labels.get(v.id) ?? "", visits: v.visits.length, hasPosition: v.lat !== null,
  }));
}

/* ------------------------------------------------------------- data health */

export function getImportReport() {
  const run = db.select().from(s.importRuns).orderBy(desc(s.importRuns.id)).limit(1).get();
  const issues = db
    .select()
    .from(s.importIssues)
    .orderBy(
      sql`CASE ${s.importIssues.severity} WHEN 'error' THEN 0 WHEN 'warning' THEN 1 ELSE 2 END`,
      asc(s.importIssues.kind),
    )
    .all();
  return {
    runAt: run?.runAt ?? null,
    stats: run ? (JSON.parse(run.stats) as Record<string, number>) : null,
    issues,
  };
}

export { refs };
