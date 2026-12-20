/**
 * Seed the Games shelf from `../d/Video Games/video-games.json`.
 *
 *   npx tsx scripts/import-games.ts   (also run by `npm run import`)
 *
 * Additive, like the film import: a game already in the database is left as it
 * is. The only thing filled in on an existing row is a missing cover, when one
 * has since appeared in `../src/Game Covers/` (named by the title's slug).
 */
import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { openDb } from "../src/db/connect";
import * as s from "../src/db/schema";
import { parseRating, slugify } from "../src/lib/import-format";
import { copyAsset, isImage } from "../src/lib/assets";

const ROOT = process.cwd();
const SEED = path.resolve(ROOT, "../d/Video Games/video-games.json");
const COVERS = path.resolve(ROOT, "../src/Game Covers");
const PUB = path.join(ROOT, "public", "games");

interface SeedGame {
  id: string; title: string; year: number | null; status: string | null;
  series: string | null; rating: string | null; hours: number | null;
  finishedOn: string | null; summary?: string | null; createdTime: string | null;
  notionUrl?: string | null;
}

if (!fs.existsSync(SEED)) {
  console.log("Games: no seed file at ../d/Video Games/video-games.json, skipped.");
  process.exit(0);
}

const coverFiles = fs.existsSync(COVERS) ? fs.readdirSync(COVERS).filter(isImage) : [];
function coverFor(slug: string) {
  const file = coverFiles.find((f) => path.parse(f).name === slug);
  if (!file) return null;
  return { coverPath: `/games/${copyAsset(path.join(COVERS, file), PUB, slug)}`, coverSource: file };
}

const { sqlite, db } = openDb();
const { games } = JSON.parse(fs.readFileSync(SEED, "utf8")) as { games: SeedGame[] };
let added = 0, covered = 0;
const noCover: string[] = [];

db.transaction((tx) => {
  for (const g of games) {
    const slug = slugify(g.title);
    const existing = tx.select().from(s.games).where(eq(s.games.id, g.id)).get();
    const cover = coverFor(slug);

    if (!existing) {
      tx.insert(s.games).values({
        id: g.id,
        title: g.title.trim(),
        slug,
        year: g.year,
        status: g.status,
        series: g.series,
        ratingRaw: g.rating,
        ratingValue: parseRating(g.rating),
        hours: g.hours,
        finishedOn: g.finishedOn,
        summary: g.summary?.trim() || null,
        createdTime: g.createdTime,
        coverPath: cover?.coverPath ?? null,
        coverSource: cover?.coverSource ?? null,
        sourceUrl: g.notionUrl ?? null,
      }).run();
      added++;
      if (cover) covered++;
    } else if (!existing.coverPath && cover) {
      tx.update(s.games).set(cover).where(eq(s.games.id, g.id)).run();
      covered++;
    }
    if (!cover && !existing?.coverPath) noCover.push(g.title);
  }
});
sqlite.close();

console.log(`\nGames: ${added} added, ${covered} covers attached, ${games.length} in the seed.`);
if (noCover.length) console.log(`  ! no cover yet for: ${noCover.join(", ")}`);
