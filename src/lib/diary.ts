/** Shaping diary events into days and months. */
import { formatMonth, pluralize, listText } from "./format";
import { isScreen } from "./kinds";
import type { DiaryEvent } from "./items";

export const DIARY_FILTERS = { watched: "Watched", read: "Read", played: "Played" } as const;
export type DiaryFilter = keyof typeof DIARY_FILTERS;

export function filterOf(e: DiaryEvent): DiaryFilter {
  if (isScreen(e.item.kind)) return "watched";
  return e.item.kind === "game" ? "played" : "read";
}

export interface DiaryDay {
  date: string;
  events: DiaryEvent[];
  /** Things catalogued together: known only by the day they were typed in, not a day they happened. */
  filed: DiaryEvent[];
}
export interface DiaryMonth { key: string; title: string; days: DiaryDay[]; summary: string }

/** More undated things than this on one day is somebody cataloguing, not a very full day. */
const FILING = 5;

export function byDay(events: DiaryEvent[]): DiaryDay[] {
  const days = new Map<string, DiaryEvent[]>();
  for (const e of events) days.set(e.date, [...(days.get(e.date) ?? []), e]);
  return [...days].map(([date, all]) => {
    const undated = all.filter((e) => !e.dated);
    const filing = undated.length > FILING;
    return { date, events: filing ? all.filter((e) => e.dated) : all, filed: filing ? undated : [] };
  });
}

export function byMonth(events: DiaryEvent[]): DiaryMonth[] {
  const months = new Map<string, DiaryEvent[]>();
  for (const e of events) {
    const key = e.date.slice(0, 7);
    months.set(key, [...(months.get(key) ?? []), e]);
  }
  return [...months].map(([key, list]) => ({
    key, title: formatMonth(`${key}-01`)!, days: byDay(list), summary: tallyText(list),
  }));
}

/** "7 films, 1 show and 2 books", counting each thing once. */
export function tallyText(events: DiaryEvent[]): string {
  const n = (test: (e: DiaryEvent) => boolean) => new Set(events.filter(test).map((e) => e.item.id)).size;
  return listText(([
    ["film", "film"], ["show", "show"], ["book", "book"], ["article", "article"], ["game", "game"],
  ] as const).flatMap(([kind, word]) => {
    const count = n((e) => e.item.kind === kind);
    return count ? [pluralize(count, word)] : [];
  }));
}
