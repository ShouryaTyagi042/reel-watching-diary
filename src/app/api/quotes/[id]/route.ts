import { deleteLine, updateLine, type LineInput } from "@/lib/mutations";
import { readBody, respond } from "@/lib/api";
import { withAdmin } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withAdmin((req: Request, { params }: Ctx) =>
  respond(async () => updateLine((await params).id, (await readBody(req)) as LineInput)));

export const DELETE = withAdmin((_req: Request, { params }: Ctx) =>
  respond(async () => deleteLine((await params).id)));
