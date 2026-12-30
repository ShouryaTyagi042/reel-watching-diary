import { addLine, type LineInput } from "@/lib/mutations";
import { readBody, respond } from "@/lib/api";
import { withAdmin } from "@/lib/auth";

/** Keep a line. */
export const POST = withAdmin((req: Request, _ctx: unknown) =>
  respond(async () => addLine((await readBody(req)) as LineInput), { status: 201 }));
