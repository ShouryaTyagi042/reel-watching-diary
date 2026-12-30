/**
 * Seed the Articles section from `../d/Articles/articles.json`.
 *
 *   npx tsx scripts/import-articles.ts   (also run by `npm run import`)
 *
 * Additive, like the books import: an article already in the database is left
 * as it is, except that a missing link is filled in once the seed has one.
 */
import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { openDb } from "../src/db/connect";
import * as s from "../src/db/schema";
import { parseRating, slugify } from "../src/lib/import-format";

const SEED = path.resolve(process.cwd(), "../d/Articles/articles.json");

interface SeedArticle {
  id: string; title: string; url: string | null; site?: string | null;
  authors?: string[]; publishedOn?: string | null; status: string | null;
  genres?: string[]; rating: string | null; summary?: string | null;
  notes?: string | null; createdTime: string | null; notionUrl?: string | null;
}

if (!fs.existsSync(SEED)) {
  console.log("Articles: no seed file at ../d/Articles/articles.json, skipped.");
  process.exit(0);
}

const { sqlite, db } = openDb();
const { articles } = JSON.parse(fs.readFileSync(SEED, "utf8")) as { articles: SeedArticle[] };
let added = 0;
const noLink: string[] = [];

/** The link, if it is one a browser should follow. */
function webUrl(raw: string | null): string | null {
  if (!raw || !URL.canParse(raw)) return null;
  const url = new URL(raw);
  return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
}

db.transaction((tx) => {
  for (const a of articles) {
    const url = webUrl(a.url);
    const existing = tx.select().from(s.articles).where(eq(s.articles.id, a.id)).get();
    if (!existing) {
      tx.insert(s.articles).values({
        id: a.id,
        title: a.title.trim(),
        slug: slugify(a.title),
        url,
        site: a.site ?? null,
        authors: a.authors?.join(", ") || null,
        publishedOn: a.publishedOn ?? null,
        status: a.status,
        genres: a.genres?.join(", ") || null,
        ratingRaw: a.rating,
        ratingValue: parseRating(a.rating),
        summary: a.summary?.trim() || null,
        notes: a.notes?.trim() || null,
        createdTime: a.createdTime,
        sourceUrl: a.notionUrl ?? null,
      }).run();
      added++;
    } else if (!existing.url && url) {
      tx.update(s.articles).set({ url }).where(eq(s.articles.id, a.id)).run();
    }
    if (!url && !existing?.url) noLink.push(a.title);
  }
});
sqlite.close();

console.log(`\nArticles: ${added} added, ${articles.length} in the seed.`);
if (noLink.length) console.log(`  ! no link for: ${noLink.join(", ")}`);
