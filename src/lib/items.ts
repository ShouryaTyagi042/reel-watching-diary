/**
 * The whole archive as one list.
 *
 * The library, the diary, genres, people and search all ask questions that cut
 * across films, books, games and articles. Rather than four queries each with
 * its own joins and row shape, everything is read once per request into `Item`
 * and filtered in memory. A personal archive is hundreds of rows and this takes
 * a few milliseconds; it would want revisiting somewhere past ten thousand.
 *
 * `Item` goes to client components, so nothing here may carry a position.
 */
import "server-only";
import { cache } from "react";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { slugify } from "./import-format";
import { dayOf } from "./format";
import { isScreen, stateOf, type Item, type Kind, type Ref } from "./kinds";

/** Split a comma-joined column into names, each with the slug of its page. */
export function refs(joined: string | null): Ref[] {
  return (joined ?? "").split(",").map((g) => g.trim()).filter(Boolean)
    .map((name) => ({ name, slug: slugify(name) }));
}

function groupBy<T>(rows: T[], key: (r: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const r of rows) {
    const k = key(r);
    const seen = m.get(k);
    if (seen) seen.push(r);
    else m.set(k, [r]);
  }
  return m;
}

const strip = ({ name, slug }: Ref): Ref => ({ name, slug });

/** The opening of a note as plain text. */
function excerpt(notes: string | null): string | null {
  if (!notes) return null;
  const plain = notes.replace(/^(###|>|\s*-)\s*/gm, "").replace(/[*`]/g, "").replace(/\s+/g, " ").trim();
  return plain.length > 220 ? `${plain.slice(0, 220).replace(/\s+\S*$/, "")}…` : plain || null;
}

function screenItems(): Item[] {
  const rows = db
    .select({ m: s.movies, visitedAt: s.cinemaVisits.visitedAt, visitSource: s.cinemaVisits.visitedAtSource,
      venueName: s.venues.name, venueSlug: s.venues.slug })
    .from(s.movies)
    .leftJoin(s.cinemaVisits, eq(s.cinemaVisits.movieId, s.movies.id))
    .leftJoin(s.venues, eq(s.venues.id, s.cinemaVisits.venueId))
    .all();
  const directors = groupBy(
    db.select({ id: s.movieDirectors.movieId, name: s.directors.name, slug: s.directors.slug })
      .from(s.movieDirectors).innerJoin(s.directors, eq(s.directors.id, s.movieDirectors.directorId)).all(),
    (r) => r.id,
  );
  const genres = groupBy(
    db.select({ id: s.movieGenres.movieId, name: s.genres.name, slug: s.genres.slug })
      .from(s.movieGenres).innerJoin(s.genres, eq(s.genres.id, s.movieGenres.genreId)).all(),
    (r) => r.id,
  );

  return rows.map(({ m, visitedAt, visitSource, venueName, venueSlug }) => {
    const kind: Kind = m.format === "TV Show" ? "show" : "film";
    const fromPhoto = visitSource === "photo-exif";
    return {
      id: m.id, kind, slug: m.slug, title: m.title, year: m.year,
      status: m.status, state: stateOf(kind, m.status), rating: m.ratingValue,
      cover: m.posterPath ?? m.posterUrl,
      by: (directors.get(m.id) ?? []).map(strip),
      genres: (genres.get(m.id) ?? []).map(strip),
      date: dayOf(m.watchedOn ?? visitedAt ?? m.createdTime),
      dated: !!m.watchedOn || fromPhoto,
      touched: m.updatedAt ?? m.createdTime,
      series: m.seriesName?.trim() || null,
      excerpt: excerpt(m.notes),
      inCinema: m.watchedInTheatre,
      // An unnamed cinema's slug spells out its coordinates, so it is not a link here.
      venue: venueName && venueSlug ? { name: venueName, slug: venueSlug } : null,
    };
  });
}

function bookItems(): Item[] {
  const authors = groupBy(
    db.select({ id: s.bookAuthors.bookId, name: s.authors.name, slug: s.authors.slug })
      .from(s.bookAuthors).innerJoin(s.authors, eq(s.authors.id, s.bookAuthors.authorId))
      .orderBy(asc(s.bookAuthors.position)).all(),
    (r) => r.id,
  );
  return db.select().from(s.books).all().map((b) => ({
    id: b.id, kind: "book", slug: b.slug, title: b.title, year: b.year,
    status: b.status, state: stateOf("book", b.status), rating: b.ratingValue,
    cover: b.coverPath, by: (authors.get(b.id) ?? []).map(strip), genres: refs(b.genres),
    date: dayOf(b.finishedOn ?? b.createdTime), dated: !!b.finishedOn,
    touched: b.updatedAt ?? b.createdTime, series: null, excerpt: excerpt(b.notes),
    page: b.currentPage, pages: b.pageCount, summary: b.summary,
  }));
}

function gameItems(): Item[] {
  const developers = groupBy(
    db.select({ id: s.gameCompanies.gameId, name: s.companies.name, slug: s.companies.slug })
      .from(s.gameCompanies).innerJoin(s.companies, eq(s.companies.id, s.gameCompanies.companyId))
      .where(eq(s.gameCompanies.role, "developer")).orderBy(asc(s.companies.name)).all(),
    (r) => r.id,
  );
  return db.select().from(s.games).all().map((g) => ({
    id: g.id, kind: "game", slug: g.slug, title: g.title, year: g.year,
    status: g.status, state: stateOf("game", g.status), rating: g.ratingValue,
    cover: g.coverPath, by: (developers.get(g.id) ?? []).map(strip), genres: refs(g.genres),
    date: dayOf(g.finishedOn ?? g.createdTime), dated: !!g.finishedOn,
    touched: g.updatedAt ?? g.createdTime, series: g.series, excerpt: excerpt(g.notes),
    hours: g.hours, platform: g.platform,
  }));
}

function articleItems(): Item[] {
  return db.select().from(s.articles).all().map((a) => ({
    id: a.id, kind: "article", slug: a.slug, title: a.title, year: a.publishedOn ? Number(a.publishedOn.slice(0, 4)) : null,
    status: a.status, state: stateOf("article", a.status), rating: a.ratingValue,
    cover: null, by: refs(a.authors), genres: refs(a.genres),
    date: dayOf(a.finishedOn ?? a.createdTime), dated: !!a.finishedOn,
    touched: a.updatedAt ?? a.createdTime, series: null, excerpt: excerpt(a.notes),
    url: a.url, site: a.site, publishedOn: a.publishedOn, summary: a.summary,
  }));
}

/** Everything, most recently touched first. */
export const getItems = cache((): Item[] =>
  [...screenItems(), ...bookItems(), ...gameItems(), ...articleItems()].sort(byRecent),
);

export function byRecent(a: Item, b: Item): number {
  return (b.touched ?? "").localeCompare(a.touched ?? "") || a.title.localeCompare(b.title);
}

export function byRating(a: Item, b: Item): number {
  return (b.rating ?? -1) - (a.rating ?? -1) || (b.date ?? "").localeCompare(a.date ?? "");
}

/** Other things in the same series, in release order. */
export function inSeries(item: Pick<Item, "id" | "series" | "kind">): Item[] {
  if (!item.series) return [];
  const screen = isScreen(item.kind);
  return getItems()
    .filter((i) => i.series === item.series && isScreen(i.kind) === screen)
    .sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999));
}

export interface Tally extends Ref {
  count: number;
}

/** How many items carry each ref, most first. */
export function tally(items: Item[], pick: (i: Item) => Ref[]): Tally[] {
  const m = new Map<string, Tally>();
  for (const r of items.flatMap(pick)) {
    const seen = m.get(r.slug);
    if (seen) seen.count++;
    else m.set(r.slug, { ...r, count: 1 });
  }
  return [...m.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/* ------------------------------------------------------- cinema visits --- */

export interface Visit {
  key: string;
  item: Item;
  /** YYYY-MM-DD */
  date: string | null;
  venueId: string | null;
  again: boolean;
  note: string | null;
}

/** Every time something was seen in a cinema, first viewings and rewatches alike, newest first. */
export const getVisits = cache((): Visit[] => {
  const items = new Map(getItems().map((i) => [i.id, i]));
  const first = db.select().from(s.cinemaVisits).all().map((v) => ({
    key: v.id, item: items.get(v.movieId)!, date: dayOf(items.get(v.movieId)?.date), venueId: v.venueId, again: false, note: null,
  }));
  const again = db.select().from(s.rewatches).where(eq(s.rewatches.inCinema, true)).all().map((r) => ({
    key: r.id, item: items.get(r.movieId)!, date: r.watchedOn, venueId: r.venueId, again: true, note: r.note,
  }));
  return [...first, ...again].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
});

/* --------------------------------------------------------------- diary --- */

export interface DiaryEvent {
  key: string;
  item: Item;
  date: string;
  /** "Watched", "Watched again", "Finished"… */
  verb: string;
  /** False when all that is known is the day it was logged. */
  dated: boolean;
  again: boolean;
  inCinema: boolean;
  venue: Ref | null;
  note: string | null;
}

/** Everything that happened, newest first. Things only saved for later have not happened yet. */
export const getDiary = cache((): DiaryEvent[] => {
  const items = getItems();
  const byId = new Map(items.map((i) => [i.id, i]));
  const events: DiaryEvent[] = items
    .filter((i) => i.state !== "next" && i.date)
    .map((i) => ({
      key: i.id, item: i, date: i.date!, verb: diaryVerb(i), dated: i.dated, again: false,
      inCinema: !!i.inCinema, venue: i.venue ?? null, note: isScreen(i.kind) || i.kind === "game" ? i.excerpt : null,
    }));

  const rewatches = db
    .select({ r: s.rewatches, venueName: s.venues.name, venueSlug: s.venues.slug })
    .from(s.rewatches).leftJoin(s.venues, eq(s.venues.id, s.rewatches.venueId))
    .orderBy(desc(s.rewatches.watchedOn)).all();
  for (const { r, venueName, venueSlug } of rewatches) {
    const item = byId.get(r.movieId);
    if (!item) continue;
    events.push({
      key: r.id, item, date: r.watchedOn, verb: "Watched again", dated: true, again: true, inCinema: r.inCinema,
      venue: venueName && venueSlug ? { name: venueName, slug: venueSlug } : null, note: r.note,
    });
  }
  // Within a day: the evening at the cinema first, then by what was touched last.
  return events.sort((a, b) =>
    b.date.localeCompare(a.date) || Number(b.inCinema) - Number(a.inCinema) || byRecent(a.item, b.item));
});

function diaryVerb(i: Item): string {
  if (i.state === "now") return isScreen(i.kind) ? "Started watching" : i.kind === "game" ? "Playing" : "Started reading";
  if (isScreen(i.kind)) return "Watched";
  if (i.kind === "game") return i.state === "left" ? "Gave up on" : i.status ? "Completed" : "Played";
  return "Finished";
}
