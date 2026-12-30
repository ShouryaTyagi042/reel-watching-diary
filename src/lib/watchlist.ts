/** Deciding what comes next from what has been saved. */
import { isScreen, type Item } from "./kinds";

export interface Series {
  name: string;
  /** Every entry in the series, in release order, seen or not. */
  all: Item[];
  seen: number;
  /** The first one not seen yet. */
  next: Item;
}

const added = (i: Item) => i.touched ?? "";

/** Film series with something left to see: ones already started first, then the latest saved. */
export function openSeries(items: Item[]): Series[] {
  const by = new Map<string, Item[]>();
  for (const i of items) if (i.series && isScreen(i.kind)) by.set(i.series, [...(by.get(i.series) ?? []), i]);
  return [...by]
    .map(([name, list]) => {
      const all = [...list].sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999));
      return { name, all, seen: all.filter((i) => i.state === "done").length, next: all.find((i) => i.state === "next")! };
    })
    .filter((s) => s.next && s.all.length > 1)
    .sort((a, b) => Number(b.seen > 0) - Number(a.seen > 0) || added(b.next).localeCompare(added(a.next)));
}

/** What could sensibly be started now: never the third film of a series whose first is unseen. */
export function startable(items: Item[]): Item[] {
  const series = openSeries(items);
  const waiting = new Set(series.flatMap((s) => s.all.filter((i) => i.state === "next" && i !== s.next).map((i) => i.id)));
  return items.filter((i) => i.state === "next" && !waiting.has(i.id));
}

/** The front of the queue: finish what was started, then the newest things saved. */
export function upNext(items: Item[]): Item[] {
  const begun = new Set(openSeries(items).filter((s) => s.seen > 0).map((s) => s.next.id));
  return startable(items).sort((a, b) => Number(begun.has(b.id)) - Number(begun.has(a.id)) || added(b).localeCompare(added(a)));
}
