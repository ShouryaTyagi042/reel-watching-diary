import { addRewatch, removeRewatch, ValidationError, type RewatchInput } from "@/lib/mutations";
import { readBody, respond } from "@/lib/api";
import { withAdmin } from "@/lib/auth";

/** Record watching something again. */
export const POST = withAdmin((req: Request, { params }: { params: Promise<{ slug: string }> }) =>
  respond(async () => addRewatch((await params).slug, (await readBody(req)) as RewatchInput), { status: 201 }));

/** Remove one viewing, by `?id=`. */
export const DELETE = withAdmin((req: Request, _ctx: { params: Promise<{ slug: string }> }) =>
  respond(() => {
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ValidationError("Say which viewing to remove.");
    return removeRewatch(id);
  }));
