/** Presentation helpers. Shared by server components and client components. */

/** Ratings are whole numbers out of this. */
export const RATING_MAX = 10;

/** "7/10", or null when unrated. */
export function ratingText(value: number | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return `${Number.isInteger(value) ? value : value.toFixed(1)}/${RATING_MAX}`;
}

/**
 * Read a stored date. A bare YYYY-MM-DD is a day on the wall calendar, so it is
 * read as local midnight; `new Date` would take it as UTC and, west of
 * Greenwich, show the day before.
 */
export function toDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const d = day ? new Date(+day[1], +day[2] - 1, +day[3]) : new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

const fmt = (o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat("en-GB", o);
  return (iso: string | null | undefined): string | null => {
    const d = toDate(iso);
    return d && f.format(d);
  };
};

/** "19 Dec 2026" */
export const formatDate = fmt({ day: "numeric", month: "short", year: "numeric" });
export const formatDateTime = fmt({ day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
/** "Saturday 19 December" */
export const formatLongDay = fmt({ weekday: "long", day: "numeric", month: "long" });
/** "19 Dec" */
export const formatShortDay = fmt({ day: "numeric", month: "short" });
/** "December 2026" */
export const formatMonth = fmt({ month: "long", year: "numeric" });

/** The local calendar day of a stored date, as YYYY-MM-DD. */
export function dayOf(iso: string | null | undefined): string | null {
  const d = toDate(iso);
  if (!d) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const today = () => dayOf(new Date().toISOString())!;

export function yearOf(iso: string | null | undefined): number | null {
  return toDate(iso)?.getFullYear() ?? null;
}

/** Four places is about eleven metres. */
export function coordText(lat: number | null, lng: number | null): string | null {
  if (lat === null || lng === null) return null;
  return `${lat.toFixed(4)}° ${lat >= 0 ? "N" : "S"}  ${lng.toFixed(4)}° ${lng >= 0 ? "E" : "W"}`;
}

export function mapUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;
}

export function pluralize(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "a", "a and b", "a, b and c" */
export function listText(parts: string[]): string {
  if (parts.length < 2) return parts[0] ?? "";
  return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

export function average(values: (number | null)[]): number | null {
  const v = values.filter((x): x is number => x !== null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
