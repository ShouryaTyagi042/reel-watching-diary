/**
 * Creating and editing books, games and articles.
 *
 * Like `entry.ts` for films: no server-only import, and parameterised on a
 * database handle. Fields are validated the same way for a new entry and an
 * edit, so `readFields` serves both, and an absent field is left alone.
 */
import { eq, and } from "drizzle-orm";
import * as s from "@/db/schema";
import { slugify } from "./import-format";
import {
  appId, dedupe, localToday, readDay, readInt, readRating, readText, readTitle, toRatingString,
  ValidationError, type DiaryDb,
} from "./entry";
import { KINDS } from "./kinds";

export const SHELVES = { books: "book", games: "game", articles: "article" } as const;
export type Shelf = keyof typeof SHELVES;
export const isShelf = (v: string): v is Shelf => Object.hasOwn(SHELVES, v);

const TABLES = { books: s.books, games: s.games, articles: s.articles } as const;

const COMMON = ["title", "status", "rating", "genres", "finishedOn", "summary", "notes"] as const;
export const SHELF_FIELDS: Record<Shelf, readonly string[]> = {
  books: [...COMMON, "year", "authors", "currentPage", "pageCount"],
  games: [...COMMON, "year", "series", "hours", "platform", "developers", "publishers"],
  articles: [...COMMON, "url", "site", "publishedOn", "authors"],
};

export type ShelfInput = Record<string, unknown>;

const NOT_FOUND = "No entry with that address.";
export const isNotFound = (e: unknown) => e instanceof ValidationError && e.message === NOT_FOUND;

const str = (v: unknown, name: string): string | null => {
  if (v === null || v === undefined) return null;
  if (typeof v !== "string" && typeof v !== "number") throw new ValidationError(`${name} must be text.`);
  return `${v}`;
};

function names(v: unknown, name: string): string[] {
  if (v === null || v === undefined) return [];
  if (!Array.isArray(v) || v.some((x) => typeof x !== "string")) throw new ValidationError(`${name} must be a list of names.`);
  // Stored comma-joined in places, so a comma inside a name would split it.
  return dedupe((v as string[]).map((x) => x.replace(/,/g, " ").replace(/\s+/g, " ")));
}

/** Only ever a web address: this is rendered as a link. */
function readUrl(v: string | null): string | null {
  if (!v?.trim()) return null;
  let url: URL;
  try {
    url = new URL(v.trim());
  } catch {
    throw new ValidationError("That link is not a web address. Include the https://.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new ValidationError("The link must start with http or https.");
  return url.href;
}

/** The columns an input sets. Relations are written separately. */
function readFields(shelf: Shelf, input: ShelfInput): Record<string, unknown> {
  const unknown = Object.keys(input).filter((k) => !SHELF_FIELDS[shelf].includes(k));
  if (unknown.length) throw new ValidationError(`Not editable: ${unknown.join(", ")}.`);

  const set: Record<string, unknown> = {};
  const has = (k: string) => input[k] !== undefined;
  const text = (k: string, name: string, max: number) => { if (has(k)) set[k] = readText(str(input[k], name), name, max); };

  if (has("title")) set.title = readTitle(str(input.title, "Title"));
  if (has("status")) {
    const status = str(input.status, "Status")?.trim() || null;
    const allowed = Object.values(KINDS[SHELVES[shelf]].statuses) as string[];
    if (status && !allowed.includes(status)) throw new ValidationError(`Status must be one of: ${allowed.join(", ")}.`);
    set.status = status;
  }
  if (has("rating")) {
    const value = readRating(str(input.rating, "Rating"));
    set.ratingValue = value;
    set.ratingRaw = value === null ? null : toRatingString(value);
  }
  if (has("genres")) set.genres = names(input.genres, "Genres").join(", ") || null;
  if (has("finishedOn")) set.finishedOn = readDay(str(input.finishedOn, "The finish date"));
  if (has("year")) set.year = readInt(str(input.year, "Year"), "Year", -3000, 2200);
  text("summary", "The summary", 5_000);
  text("notes", "The note", 50_000);
  text("series", "The series", 200);
  text("platform", "The platform", 100);
  text("site", "The publication", 200);
  if (has("currentPage")) set.currentPage = readInt(str(input.currentPage, "Page"), "Page", 0, 50_000);
  if (has("pageCount")) set.pageCount = readInt(str(input.pageCount, "Page count"), "Page count", 1, 50_000);
  if (has("url")) set.url = readUrl(str(input.url, "The link"));
  if (has("publishedOn")) set.publishedOn = readDay(str(input.publishedOn, "The publication date"));
  if (has("hours")) {
    const raw = str(input.hours, "Hours")?.trim();
    const hours = raw ? Number(raw) : null;
    if (hours !== null && (!Number.isFinite(hours) || hours < 0 || hours > 100_000)) throw new ValidationError("Hours must be a number, zero or more.");
    set.hours = hours;
  }
  // An article's authors are a comma-joined column; a book's are rows.
  if (shelf === "articles" && has("authors")) set.authors = names(input.authors, "Authors").join(", ") || null;
  return set;
}

function writeRelations(db: DiaryDb, shelf: Shelf, id: string, input: ShelfInput) {
  if (shelf === "books" && input.authors !== undefined) {
    db.delete(s.bookAuthors).where(eq(s.bookAuthors.bookId, id)).run();
    names(input.authors, "Authors").forEach((name, position) => {
      const slug = slugify(name);
      let author = db.select().from(s.authors).where(eq(s.authors.slug, slug)).get();
      author ??= db.insert(s.authors).values({ id: appId(), name, slug }).returning().get();
      db.insert(s.bookAuthors).values({ bookId: id, authorId: author.id, position }).onConflictDoNothing().run();
    });
  }
  if (shelf === "games") {
    for (const [field, role] of [["developers", "developer"], ["publishers", "publisher"]] as const) {
      if (input[field] === undefined) continue;
      db.delete(s.gameCompanies).where(and(eq(s.gameCompanies.gameId, id), eq(s.gameCompanies.role, role))).run();
      for (const name of names(input[field], "Companies")) {
        const slug = slugify(name);
        let company = db.select().from(s.companies).where(eq(s.companies.slug, slug)).get();
        company ??= db.insert(s.companies).values({ id: appId(), name, slug }).returning().get();
        db.insert(s.gameCompanies).values({ gameId: id, companyId: company.id, role }).onConflictDoNothing().run();
      }
    }
  }
}

function freeSlug(db: DiaryDb, shelf: Shelf, title: string): string {
  const t = TABLES[shelf];
  const root = slugify(title);
  for (let n = 1; ; n++) {
    const slug = n === 1 ? root : `${root}-${n}`;
    if (!db.select({ id: t.id }).from(t).where(eq(t.slug, slug)).get()) return slug;
  }
}

export function createShelfEntry(db: DiaryDb, shelf: Shelf, input: ShelfInput) {
  const set = readFields(shelf, { title: "", ...input });
  // A finish date only means something for a thing that is finished with.
  const { statuses } = KINDS[SHELVES[shelf]];
  if (set.status === statuses.next || set.status === statuses.now) set.finishedOn = null;
  const id = appId();
  const slug = freeSlug(db, shelf, set.title as string);
  db.insert(TABLES[shelf] as typeof s.books)
    .values({ ...set, id, slug, title: set.title as string, createdTime: new Date().toISOString() }).run();
  writeRelations(db, shelf, id, input);
  return { id, slug, title: set.title as string };
}

export function updateShelfEntry(db: DiaryDb, shelf: Shelf, slug: string, input: ShelfInput) {
  const t = TABLES[shelf] as typeof s.books;
  const row = db.select().from(t).where(eq(t.slug, slug)).get();
  if (!row) throw new ValidationError(NOT_FOUND);
  const set = readFields(shelf, input);

  const { statuses } = KINDS[SHELVES[shelf]];
  if (set.status !== undefined && set.status !== row.status) {
    // Finishing something without saying when means today.
    if (set.status === statuses.done && input.finishedOn === undefined && !row.finishedOn) set.finishedOn = localToday();
    if (set.status === statuses.next || set.status === statuses.now) set.finishedOn = null;
  }
  // The address does not follow the title: other pages and bookmarks point at it.
  db.update(t).set({ ...set, updatedAt: new Date().toISOString() }).where(eq(t.id, row.id)).run();
  writeRelations(db, shelf, row.id, input);
  return { slug };
}
