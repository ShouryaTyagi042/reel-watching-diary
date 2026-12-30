/**
 * Fetch cover art for the books in the seed file.
 *
 *   npx tsx scripts/fetch-book-covers.ts [--force]
 *
 * For every book in `../d/Books/books.json` with no image in
 * `../src/Book Covers/` yet, downloads its `coverUrl` when the seed names one,
 * otherwise the lead image of its `wikipediaPage`, as `<slug>.<ext>`. A cover
 * you put there yourself is never replaced unless you pass --force.
 *
 * Only an article Wikipedia describes as a book is accepted, so a title that
 * lands on the wrong page is reported rather than given the wrong art.
 * Run `npm run import` afterwards to copy the covers into the app.
 */
import fs from "node:fs";
import path from "node:path";
import { slugify } from "../src/lib/import-format";
import { isImage } from "../src/lib/assets";

const ROOT = process.cwd();
const SEED = path.resolve(ROOT, "../d/Books/books.json");
const COVERS = path.resolve(ROOT, "../src/Book Covers");
const FORCE = process.argv.includes("--force");
const UA = "ReelDiary/1.0 (personal film diary, local single-user use)";
const EXT: Record<string, string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

interface SeedBook { title: string; wikipediaPage?: string | null; coverUrl?: string | null }
interface Summary { description?: string; originalimage?: { source: string }; thumbnail?: { source: string } }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Wikimedia rate-limits bursts with 429, so pace requests and back off when told to. */
async function get(url: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    await sleep(800);
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (res.status !== 429 || attempt >= 4) return res;
    await sleep((Number(res.headers.get("retry-after")) || 5 * (attempt + 1)) * 1000);
  }
}

/** Where to download a book's cover from, or why there is nowhere. */
async function artFor(b: SeedBook): Promise<{ url: string } | { why: string }> {
  if (b.coverUrl) return { url: b.coverUrl };
  const page = b.wikipediaPage ?? b.title;
  const res = await get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(page.replace(/ /g, "_"))}?redirect=true`);
  if (!res.ok) return { why: `no page "${page}"` };
  const sum = (await res.json()) as Summary;
  if (!/\b(book|novel|novella|story|memoir)\b/i.test(sum.description ?? "")) {
    return { why: `not a book: ${sum.description ?? "?"} at "${page}"` };
  }
  const url = sum.originalimage?.source ?? sum.thumbnail?.source;
  return url ? { url } : { why: `no image at "${page}"` };
}

async function main() {
  const { books } = JSON.parse(fs.readFileSync(SEED, "utf8")) as { books: SeedBook[] };
  fs.mkdirSync(COVERS, { recursive: true });
  let fetched = 0, kept = 0, missed = 0;

  for (const b of books) {
    const slug = slugify(b.title);
    const have = fs.readdirSync(COVERS).find((f) => isImage(f) && path.parse(f).name === slug);
    if (have && !FORCE) { kept++; console.log(`  kept     ${b.title}  (${have})`); continue; }

    const art = await artFor(b);
    if ("why" in art) { missed++; console.log(`  MISSED   ${b.title}  (${art.why})`); continue; }

    const img = await get(art.url);
    const type = (img.headers.get("content-type") ?? "").split(";")[0];
    const ext = EXT[type];
    const buf = Buffer.from(await img.arrayBuffer());
    if (!img.ok || !ext || buf.length < 1500) {
      missed++;
      console.log(`  MISSED   ${b.title}  (download failed: ${img.status} ${type})`);
      continue;
    }
    if (have) fs.rmSync(path.join(COVERS, have));
    fs.writeFileSync(path.join(COVERS, `${slug}${ext}`), buf);
    fetched++;
    console.log(`  fetched  ${b.title}  [${new URL(art.url).hostname}, ${Math.round(buf.length / 1024)}KB]`);
  }

  console.log(`\n${fetched} fetched, ${kept} already had one, ${missed} missed.`);
  if (fetched) console.log("Run `npm run import` to copy them into the app.");
}

main().catch((e) => { console.error(e); process.exit(1); });
