import { deleteEntry, updateOnShelf, ValidationError } from "@/lib/mutations";
import { readBody, respond } from "@/lib/api";
import { isShelf } from "@/lib/shelf";
import { withAdmin } from "@/lib/auth";

type Ctx = { params: Promise<{ shelf: string; slug: string }> };

/** Edit a book, a game or an article. Only the fields present in the body are touched. */
export const PATCH = withAdmin((req: Request, { params }: Ctx) =>
  respond(async () => {
    const { shelf, slug } = await params;
    if (!isShelf(shelf)) throw new ValidationError("No shelf by that name.");
    return updateOnShelf(shelf, slug, await readBody(req));
  }));

export const DELETE = withAdmin((_req: Request, { params }: Ctx) =>
  respond(async () => {
    const { shelf, slug } = await params;
    if (!isShelf(shelf)) throw new ValidationError("No shelf by that name.");
    return deleteEntry(shelf, slug);
  }));
