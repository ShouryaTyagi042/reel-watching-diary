/** What the entry form edits, and how it is written for each kind of thing. */
import { isScreen, type Kind } from "./kinds";

export interface EntryValues {
  kind: Kind;
  title: string;
  status: string;
  rating: string;
  day: string;
  notes: string;
  summary: string;
  genres: string[];
  /** Directors, authors or developers. */
  makers: string[];
  cast: string[];
  publishers: string[];
  year: string;
  series: string;
  inCinema: boolean;
  hours: string;
  platform: string;
  page: string;
  pages: string;
  url: string;
  site: string;
  publishedOn: string;
}

export const BLANK: EntryValues = {
  kind: "film", title: "", status: "", rating: "", day: "", notes: "", summary: "", genres: [], makers: [], cast: [], publishers: [],
  year: "", series: "", inCinema: false, hours: "", platform: "", page: "", pages: "", url: "", site: "", publishedOn: "",
};

const or = (v: string) => v.trim() || null;

/** The body the write route for this kind expects. */
export function toBody(v: EntryValues): Record<string, unknown> {
  const common = { title: v.title, status: or(v.status), rating: or(v.rating), genres: v.genres, notes: or(v.notes) };
  if (isScreen(v.kind)) {
    return {
      ...common, year: or(v.year), format: v.kind === "show" ? "TV Show" : "Movie", watchedOn: or(v.day),
      watchedInTheatre: v.inCinema, directors: v.makers, cast: v.cast, seriesName: or(v.series),
    };
  }
  const shelf = { ...common, finishedOn: or(v.day), summary: or(v.summary) };
  if (v.kind === "book") return { ...shelf, year: or(v.year), authors: v.makers, currentPage: or(v.page), pageCount: or(v.pages) };
  if (v.kind === "game") {
    return { ...shelf, year: or(v.year), developers: v.makers, publishers: v.publishers, series: or(v.series), hours: or(v.hours), platform: or(v.platform) };
  }
  return { ...shelf, authors: v.makers, url: or(v.url), site: or(v.site), publishedOn: or(v.publishedOn) };
}

/** Only what differs, so an edit cannot disturb a field nobody touched. */
export function changes(before: EntryValues, after: EntryValues): Record<string, unknown> {
  const was = toBody(before);
  return Object.fromEntries(Object.entries(toBody(after)).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(was[k])));
}
