import { createOnShelf, ValidationError } from "@/lib/mutations";
import { readBody, respond } from "@/lib/api";
import { isShelf } from "@/lib/shelf";
import { withAdmin } from "@/lib/auth";

type Ctx = { params: Promise<{ shelf: string }> };

/** Add a book, a game or an article. */
export const POST = withAdmin((req: Request, { params }: Ctx) =>
  respond(async () => {
    const { shelf } = await params;
    if (!isShelf(shelf)) throw new ValidationError("No shelf by that name.");
    return createOnShelf(shelf, await readBody(req));
  }, { status: 201 }));
