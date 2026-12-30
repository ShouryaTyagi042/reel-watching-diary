/** Reading and writing the query string, so filters survive a reload, a share and the back button. */
export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function readParams(sp: SearchParams): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(await sp)) {
    const one = (Array.isArray(v) ? v[0] : v)?.trim();
    if (one) out[k] = one;
  }
  return out;
}

/** The same address with some parameters changed. Undefined removes one. */
export function withParams(path: string, current: Record<string, string>, change: Record<string, string | undefined>): string {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...current, ...change })) if (v) next.set(k, v);
  const qs = next.toString();
  return qs ? `${path}?${qs}` : path;
}
