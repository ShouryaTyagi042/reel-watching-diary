/**
 * Fetch cover art for the games in the seed file.
 *
 *   npx tsx scripts/fetch-game-covers.ts [--force]
 *
 * Reads `../d/Video Games/video-games.json` and, for every game that has no
 * image in `../src/Game Covers/` yet, downloads the lead image of its Wikipedia
 * article (the box art) as `<slug>.<ext>`. A cover you put in that folder
 * yourself is never replaced unless you pass --force.
 *
 * Only an article Wikipedia describes as a video game is accepted, so a title
 * that lands on the wrong page is reported rather than given the wrong art.
 * Run `npm run import` afterwards to copy the covers into the app.
 */
import fs from "node:fs";
import path from "node:path";
import { slugify } from "../src/lib/import-format";
import { isImage } from "../src/lib/assets";

const ROOT = process.cwd();
const SEED = path.resolve(ROOT, "../d/Video Games/video-games.json");
const COVERS = path.resolve(ROOT, "../src/Game Covers");
const FORCE = process.argv.includes("--force");
const UA = "ReelDiary/1.0 (personal film diary, local single-user use)";
const EXT: Record<string, string> = {
  "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif",
};

interface SeedGame { title: string; wikipediaPage?: string | null }
interface Summary {
  title: string; description?: string; extract?: string;
  originalimage?: { source: string }; thumbnail?: { source: string };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Wikimedia rate-limits bursts with 429, so pace requests and back off when told to. */
async function get(url: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    await sleep(800);
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (res.status !== 429 || attempt >= 4) return res;
    const wait = Number(res.headers.get("retry-after")) || 5 * (attempt + 1);
    await sleep(wait * 1000);
  }
}

function existingCover(slug: string): string | null {
  if (!fs.existsSync(COVERS)) return null;
  return fs.readdirSync(COVERS).find((f) => isImage(f) && path.parse(f).name === slug) ?? null;
}

async function main() {
  const { games } = JSON.parse(fs.readFileSync(SEED, "utf8")) as { games: SeedGame[] };
  fs.mkdirSync(COVERS, { recursive: true });
  let fetched = 0, kept = 0, missed = 0;

  for (const g of games) {
    const slug = slugify(g.title);
    const have = existingCover(slug);
    if (have && !FORCE) { kept++; console.log(`  kept     ${g.title}  (${have})`); continue; }

    const page = g.wikipediaPage ?? g.title;
    const res = await get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(page.replace(/ /g, "_"))}?redirect=true`);
    const sum = res.ok ? ((await res.json()) as Summary) : null;
    const isGame = /\bgame\b/i.test(`${sum?.description ?? ""} ${sum?.extract ?? ""}`);
    const art = sum?.originalimage?.source ?? sum?.thumbnail?.source;
    if (!sum || !isGame || !art) {
      missed++;
      console.log(`  MISSED   ${g.title}  (${!sum ? "no page" : !isGame ? `not a video game: ${sum.description ?? "?"}` : "no image"} at "${page}")`);
      continue;
    }

    const img = await get(art);
    const type = (img.headers.get("content-type") ?? "").split(";")[0];
    const ext = EXT[type];
    const buf = Buffer.from(await img.arrayBuffer());
    if (!img.ok || !ext || buf.length < 1500) {
      missed++;
      console.log(`  MISSED   ${g.title}  (download failed: ${img.status} ${type})`);
      continue;
    }
    if (have) fs.rmSync(path.join(COVERS, have));
    fs.writeFileSync(path.join(COVERS, `${slug}${ext}`), buf);
    fetched++;
    console.log(`  fetched  ${g.title}  [${sum.title}, ${Math.round(buf.length / 1024)}KB]`);
  }

  console.log(`\n${fetched} fetched, ${kept} already had one, ${missed} missed.`);
  if (fetched) console.log("Run `npm run import` to copy them into the app.");
}

main().catch((e) => { console.error(e); process.exit(1); });
