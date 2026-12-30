/** Send a change from the browser. Resolves with the reply, or throws the reason it was refused. */
export async function send<T = Record<string, unknown>>(
  url: string, method: "POST" | "PATCH" | "DELETE", body?: unknown,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      ...(body instanceof FormData
        ? { body }
        : body !== undefined && { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }),
    });
  } catch {
    throw new Error("The server could not be reached. Nothing was saved.");
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.error ?? "That could not be saved.");
  return json as T;
}

export const messageOf = (e: unknown) => (e instanceof Error ? e.message : "That could not be saved.");
