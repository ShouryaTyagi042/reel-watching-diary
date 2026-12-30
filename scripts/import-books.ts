/**
 * Seed the Books shelf from `../d/Books/books.json`.
 *
 *   npx tsx scripts/import-books.ts   (also run by `npm run import`)
 *
 * Additive, like the games import: a book already in the database is left as it
 * is. The only things filled in on an existing row are a missing cover, when one
 * has since appeared in `../src/Book Covers/` (named by the title's slug),
 * genres where none are recorded, and authors for a book that has none linked yet.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { openDb } from "../src/db/connect";
import * as s from "../src/db/schema";
import { parseRating, slugify } from "../src/lib/import-format";
import { copyAsset, isImage } from "../src/lib/assets";

const ROOT = process.cwd();
const SEED = path.resolve(ROOT, "../d/Books/books.json");
const COVERS = path.resolve(ROOT, "../src/Book Covers");
const PUB = path.join(ROOT, "public", "books");

interface SeedBook {
  id: string; title: string; authors: string[]; year: number | null;
  status: string | null; genres?: string[]; rating: string | null;
  finishedOn: string | null; summary?: string | null; notes?: string | null;
  createdTime: string | null; notionUrl?: string | null;
}

if (!fs.existsSync(SEED)) {
  console.log("Books: no seed file at ../d/Books/books.json, skipped.");
  process.exit(0);
}

const coverFiles = fs.existsSync(COVERS) ? fs.readdirSync(COVERS).filter(isImage) : [];
function coverFor(slug: string) {
  const file = coverFiles.find((f) => path.parse(f).name === slug);
  if (!file) return null;
  return { coverPath: `/books/${copyAsset(path.join(COVERS, file), PUB, slug)}`, coverSource: file };
}

const { sqlite, db } = openDb();
const { books } = JSON.parse(fs.readFileSync(SEED, "utf8")) as { books: SeedBook[] };
let added = 0, covered = 0;
const noCover: string[] = [];

/** The author with this name, created if new. Matched by slug. */
function authorId(tx: Pick<typeof db, "select" | "insert">, name: string): string {
  const slug = slugify(name);
  const found = tx.select().from(s.authors).where(eq(s.authors.slug, slug)).get();
  if (found) return found.id;
  const id = crypto.createHash("sha1").update(`author:${slug}`).digest("hex").slice(0, 32);
  tx.insert(s.authors).values({ id, name, slug }).run();
  return id;
}

db.transaction((tx) => {
  for (const b of books) {
    const slug = slugify(b.title);
    const existing = tx.select().from(s.books).where(eq(s.books.id, b.id)).get();
    const cover = coverFor(slug);

    if (!existing) {
      tx.insert(s.books).values({
        id: b.id,
        title: b.title.trim(),
        slug,
        year: b.year,
        status: b.status,
        genres: b.genres?.join(", ") || null,
        ratingRaw: b.rating,
        ratingValue: parseRating(b.rating),
        finishedOn: b.finishedOn,
        summary: b.summary?.trim() || null,
        notes: b.notes?.trim() || null,
        createdTime: b.createdTime,
        coverPath: cover?.coverPath ?? null,
        coverSource: cover?.coverSource ?? null,
        sourceUrl: b.notionUrl ?? null,
      }).run();
      added++;
      if (cover) covered++;
    } else if (!existing.coverPath && cover) {
      tx.update(s.books).set(cover).where(eq(s.books.id, b.id)).run();
      covered++;
    }
    if (existing && !existing.genres && b.genres?.length) {
      tx.update(s.books).set({ genres: b.genres.join(", ") }).where(eq(s.books.id, b.id)).run();
    }
    if (!cover && !existing?.coverPath) noCover.push(b.title);

    if (!tx.select().from(s.bookAuthors).where(eq(s.bookAuthors.bookId, b.id)).get()) {
      b.authors.forEach((name, position) => {
        tx.insert(s.bookAuthors).values({ bookId: b.id, authorId: authorId(tx, name), position })
          .onConflictDoNothing().run();
      });
    }
  }
});
sqlite.close();

console.log(`\nBooks: ${added} added, ${covered} covers attached, ${books.length} in the seed.`);
if (noCover.length) console.log(`  ! no cover yet for: ${noCover.join(", ")}`);
