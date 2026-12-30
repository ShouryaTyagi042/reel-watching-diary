import { saveCover, ValidationError } from "@/lib/mutations";
import { readImage, respond } from "@/lib/api";
import { isShelf } from "@/lib/shelf";
import { withAdmin } from "@/lib/auth";

type Ctx = { params: Promise<{ shelf: string; slug: string }> };

/** Set the cover of a book or a game. */
export const POST = withAdmin((req: Request, { params }: Ctx) =>
  respond(async () => {
    const { shelf, slug } = await params;
    if (!isShelf(shelf)) throw new ValidationError("No shelf by that name.");
    return saveCover(shelf, slug, await readImage(req));
  }));
