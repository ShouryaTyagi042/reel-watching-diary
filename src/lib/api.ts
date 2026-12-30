/** What every write handler does around the write itself. */
import "server-only";
import { NextResponse } from "next/server";
import { ValidationError } from "./entry";
import { MAX_UPLOAD_BYTES } from "./paths";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Run a write, turning a refusal into a 400 (or 404) and anything else into a logged 500. */
export async function respond(write: () => unknown, { status = 200 }: { status?: number } = {}) {
  try {
    return NextResponse.json(await write(), { status });
  } catch (e) {
    if (e instanceof ValidationError) return fail(e.message, e.message.startsWith("No ") ? 404 : 400);
    console.error("Write failed:", e);
    return fail("That could not be saved. Nothing was changed.", 500);
  }
}

/** The JSON object in a request, or a ValidationError. */
export async function readBody(req: Request): Promise<Record<string, unknown>> {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new ValidationError("Expected a JSON object.");
  return body;
}

export async function readImage(req: Request): Promise<File> {
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) throw new ValidationError("Choose an image to upload.");
  if (file.size > MAX_UPLOAD_BYTES) throw new ValidationError(`That image is too large. The limit is ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.`);
  return file;
}
