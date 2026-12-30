import fs from "node:fs/promises";
import path from "node:path";

const DIRS = new Set(["posters", "shots", "people", "games", "books"]);
const TYPES: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif", gif: "image/gif",
};

/**
 * Artwork uploaded since the server started.
 *
 * `next start` lists the public folder once, at boot, and answers 404 for any
 * file added later. next.config.ts sends those requests here instead.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ dir: string; file: string }> }) {
  const { dir, file } = await params;
  const type = TYPES[path.extname(file).slice(1).toLowerCase()];
  // A plain file name in a known folder, and nothing that could climb out of it.
  if (!DIRS.has(dir) || !type || file !== path.basename(file) || file.includes("\\") || file.startsWith(".")) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const body = await fs.readFile(path.join(process.cwd(), "public", dir, file));
    return new Response(new Uint8Array(body), { headers: { "content-type": type, "cache-control": "public, max-age=0, must-revalidate" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
