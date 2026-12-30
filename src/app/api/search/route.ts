import { NextResponse } from "next/server";
import { search } from "@/lib/search";

/** Search everything. A read, so anyone may call it; positions never appear in it. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.slice(0, 100) ?? "";
  return NextResponse.json({ groups: search(q) }, { headers: { "cache-control": "no-store" } });
}
