/**
 * Look up each game's developer and publisher and record them in the seed file.
 *
 *   npx tsx scripts/fetch-game-companies.ts [--dry-run] [--force]
 *
 * For every game in `../d/Video Games/video-games.json` missing a `developers`
 * or `publishers` list, reads the matching line of its Wikipedia infobox. Those
 * lines are curated by people and name who you would expect (Rockstar Games,
 * not Take-Two; no regional distributors), which Wikidata does not. Footnotes
 * are dropped, and names in ALIASES are folded together so a label and its
 * parent share one page. Run `npm run import` afterwards to bring them in.
 */
import fs from "node:fs";
import path from "node:path";

const SEED = path.resolve(process.cwd(), "../d/Video Games/video-games.json");
const DRY = process.argv.includes("--dry-run");
const FORCE = process.argv.includes("--force");
const UA = "ReelDiary/1.0 (personal film diary, local single-user use)";

/** Labels and former names folded onto one company. */
const ALIASES: Record<string, string> = {
  "EA Sports": "Electronic Arts",
  "EA Originals": "Electronic Arts",
  "Sony Computer Entertainment": "Sony Interactive Entertainment",
  "PlayStation Studios": "Sony Interactive Entertainment",
  "Microsoft Studios": "Xbox Game Studios",
  "Microsoft Game Studios": "Xbox Game Studios",
  "Warner Bros. Interactive Entertainment": "Warner Bros. Games",
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function getText(url: string): Promise<string | null> {
  for (let attempt = 0; attempt < 5; attempt++) {
    await sleep(500);
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (res.status === 429) { await sleep(5000 * (attempt + 1)); continue; }
    return res.ok ? res.text() : null;
  }
  return null;
}

type Role = "developers" | "publishers";
interface SeedGame { title: string; wikipediaPage?: string | null; developers?: string[]; publishers?: string[] }

const raw = (page: string) =>
  getText(`https://en.wikipedia.org/w/index.php?action=raw&title=${encodeURIComponent(page)}`);

/** An article's wikitext, following one redirect. */
async function article(page: string): Promise<string | null> {
  const text = await raw(page);
  const redirect = text?.match(/^#REDIRECT\s*\[\[([^\]#|]+)/i);
  return redirect ? raw(redirect[1]) : text;
}

/** The names on one infobox line ("developer", "publisher"), or null if there is no such line. */
function infoboxNames(text: string, field: string): string[] | null {
  const line = text.match(new RegExp(`\\n\\s*\\|\\s*${field}\\s*=([\\s\\S]*?)(?=\\n\\s*\\|\\s*[a-z_ ]+=|\\n\\s*\\}\\})`, "i"))?.[1];
  if (!line) return null;

  // Footnotes and references say who handled a port or a region; drop them.
  let v = line.replace(/<ref[^>]*\/>/gi, "").replace(/<ref[\s\S]*?<\/ref>/gi, "");
  for (let prev = ""; prev !== v; ) {
    prev = v;
    v = v.replace(/\{\{\s*(efn|sfn|refn|notetag|cn|citation needed)\b[^{}]*\}\}/gi, "");
  }

  const links = [...v.matchAll(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)].map((m) => (m[2] ?? m[1]).trim());
  const names = links.length
    ? links
    : v.replace(/\{\{[^|}]*\|?/g, "").replace(/\}\}/g, "").split(/<br\s*\/?>|\||,/i).map((s) => s.trim()).filter(Boolean);
  return [...new Set(names.map((n) => ALIASES[n] ?? n))];
}

const FIELDS: [Role, string][] = [["developers", "developer"], ["publishers", "publisher"]];

async function main() {
  const seed = JSON.parse(fs.readFileSync(SEED, "utf8")) as { games: SeedGame[] };
  let found = 0, missed = 0;
  for (const g of seed.games) {
    const todo = FIELDS.filter(([role]) => FORCE || !g[role]?.length);
    if (!todo.length) continue;
    const text = await article(g.wikipediaPage ?? g.title);
    for (const [role, field] of todo) {
      const names = text ? infoboxNames(text, field) : null;
      if (!names?.length) { missed++; console.log(`  MISSED   ${g.title}  no ${field} in the infobox`); continue; }
      found++;
      g[role] = names;
      console.log(`  ${field.padEnd(9)} ${g.title}  ${names.join(", ")}`);
    }
  }
  if (!DRY) fs.writeFileSync(SEED, JSON.stringify(seed, null, 2) + "\n");
  console.log(`\n${found} found, ${missed} missed.${DRY ? " Dry run, nothing written." : ""}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
