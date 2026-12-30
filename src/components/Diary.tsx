import Link from "next/link";
import { CaretDown, FilmReel } from "@phosphor-icons/react/dist/ssr";
import { Cover } from "./Cover";
import { Rating } from "./Rating";
import { byDay, type DiaryDay } from "@/lib/diary";
import { formatLongDay, formatShortDay, pluralize, toDate } from "@/lib/format";
import { creditLine, hoursText, hrefOf, isScreen } from "@/lib/kinds";
import type { DiaryEvent } from "@/lib/items";

const weekday = (d: string) => toDate(d)!.toLocaleDateString("en-GB", { weekday: "short" });

/** Days, newest first, each with what happened on it. */
export function DayList({ events }: { events: DiaryEvent[] }) {
  return (
    <ol>
      {byDay(events).map((d, i, all) => <Day key={d.date} day={d} month={i > 0 && all[i - 1].date.slice(0, 7) !== d.date.slice(0, 7)} />)}
    </ol>
  );
}

export function Day({ day, month = false }: { day: DiaryDay; /** Name the month too, where nothing above does. */ month?: boolean }) {
  return (
    <li id={`d-${day.date}`} className="grid scroll-mt-24 grid-cols-[2.75rem_minmax(0,1fr)] gap-x-3 border-t border-line py-4 first:border-t-0 first:pt-0 sm:grid-cols-[3.5rem_minmax(0,1fr)] sm:gap-x-5">
      <h3 aria-label={formatLongDay(day.date)!}>
        <span aria-hidden className="display block text-2xl leading-none tabular-nums">{toDate(day.date)!.getDate()}</span>
        <span aria-hidden className="label mt-1 block">{month ? toDate(day.date)!.toLocaleDateString("en-GB", { month: "short" }) : weekday(day.date)}</span>
      </h3>
      <div className="space-y-5">
        {day.events.map((e) => <Entry key={e.key} e={e} />)}
        {day.filed.length > 0 && <Filed events={day.filed} />}
      </div>
    </li>
  );
}

function Entry({ e }: { e: DiaryEvent }) {
  const { item: i } = e;
  // "Watched" is what a film in a diary means. Only say what is not obvious.
  const facts = [
    e.verb === "Watched" ? (i.kind === "show" ? "Show" : null) : e.verb,
    isScreen(i.kind) ? (i.year ? `${i.year}` : null) : creditLine(i),
    i.kind === "game" ? hoursText(i.hours) : null,
  ].filter(Boolean).join(", ");
  return (
    <article className="group flex items-start gap-4">
      <Link href={hrefOf(i)} tabIndex={-1} aria-hidden className="w-12 shrink-0 sm:w-14">
        <Cover title={i.title} src={i.cover} kind={i.kind} sizes="56px" />
      </Link>
      <div className="min-w-0 flex-1 pt-0.5">
        <div className="flex items-baseline justify-between gap-4">
          <h4 className="min-w-0 text-base font-medium leading-snug">
            <Link href={hrefOf(i)} className="transition-colors hover:text-accent">{i.title}</Link>
          </h4>
          <Rating value={i.rating} />
        </div>
        {facts && <p className="meta mt-0.5">{facts}</p>}
        {e.inCinema && (
          <p className="meta mt-1 flex items-center gap-1.5">
            <FilmReel size={14} weight="fill" aria-hidden className="shrink-0 text-accent" />
            {e.venue ? <Link href={`/cinemas/${e.venue.slug}`} className="link">{e.venue.name}</Link> : "In a cinema"}
          </p>
        )}
        {e.note && <p className="words mt-2 max-w-[62ch] text-[1.0625rem] text-dim">{e.note}</p>}
      </div>
    </article>
  );
}

/** A day of cataloguing: kept, but folded, so it does not read as forty films in an evening. */
function Filed({ events }: { events: DiaryEvent[] }) {
  return (
    <details className="group/filed">
      <summary className="flex list-none items-center gap-4 rounded-control [&::-webkit-details-marker]:hidden">
        <span className="flex shrink-0 pl-3" aria-hidden>
          {events.filter((e) => e.item.cover).slice(0, 4).map((e) => (
            <span key={e.key} className="-ml-3 w-9 rounded-cover ring-2 ring-bg"><Cover title={e.item.title} src={e.item.cover} kind={e.item.kind} sizes="36px" /></span>
          ))}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{pluralize(events.length, "entry", "entries")} added to the archive</span>
          <span className="meta block">The days themselves were not recorded</span>
        </span>
        <CaretDown size={16} aria-hidden className="shrink-0 text-faint transition-transform group-open/filed:rotate-180" />
      </summary>
      <ul className="mt-4 grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {events.map((e) => (
          <li key={e.key} className="flex min-h-9 items-center justify-between gap-3">
            <Link href={hrefOf(e.item)} className="truncate text-sm transition-colors hover:text-accent">{e.item.title}</Link>
            <Rating value={e.item.rating} />
          </li>
        ))}
      </ul>
    </details>
  );
}

/** One month as a wall calendar, each day showing what it was. */
export function Calendar({ month, events }: { month: string; events: DiaryEvent[] }) {
  const [y, m] = month.split("-").map(Number);
  const length = new Date(y, m, 0).getDate();
  const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const days = new Map(byDay(events).map((d) => [Number(d.date.slice(8)), d]));
  return (
    <div className="max-w-4xl">
      <div aria-hidden className="mb-2 grid grid-cols-7 gap-1 sm:gap-2">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="label text-center sm:text-left">{d}</span>)}
      </div>
      <ol className="grid grid-cols-7 gap-1 sm:gap-2">
        {Array.from({ length }, (_, n) => {
          const d = days.get(n + 1);
          const all = d ? [...d.events, ...d.filed] : [];
          const face = all.find((e) => e.item.cover) ?? all[0];
          const box = "relative block aspect-[2/3] rounded-cover";
          return (
            <li key={n} style={n === 0 ? { gridColumnStart: lead + 1 } : undefined}>
              {!d || !face ? (
                <span className={`${box} bg-surface/60 p-1.5 text-xs text-faint tabular-nums sm:p-2.5 sm:text-sm`}>{n + 1}</span>
              ) : (
                <Link
                  href={all.length === 1 ? hrefOf(face.item) : `/diary?year=${y}#d-${d.date}`}
                  aria-label={`${formatShortDay(d.date)}: ${all.length > 3 ? pluralize(all.length, "entry", "entries") : all.map((e) => e.item.title).join(", ")}`}
                  className={`${box} group overflow-hidden`}
                >
                  <Cover title={face.item.title} src={face.item.cover} kind={face.item.kind} sizes="(max-width: 640px) 14vw, 160px" className="!absolute inset-0 h-full w-full !aspect-auto" />
                  <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/75 via-transparent to-transparent transition-colors group-hover:bg-black/25" />
                  <span aria-hidden className="absolute left-1.5 top-1.5 text-xs font-medium text-white tabular-nums sm:left-2.5 sm:top-2.5 sm:text-sm">{n + 1}</span>
                  {all.length > 1 && (
                    <span aria-hidden className="absolute bottom-1 right-1 rounded-full bg-black/80 px-1.5 py-0.5 text-xs font-medium text-white sm:bottom-2 sm:right-2">+{all.length - 1}</span>
                  )}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
