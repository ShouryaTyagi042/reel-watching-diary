import Link from "next/link";
import { FilmReel } from "@phosphor-icons/react/dist/ssr";
import { Rail } from "@/components/Card";
import { Cover } from "@/components/Cover";
import { CoverLight } from "@/components/CoverLight";
import { DayList } from "@/components/Diary";
import { PersonRow } from "@/components/Face";
import { BigLine } from "@/components/Line";
import { InProgress } from "@/components/Progress";
import { LogButton } from "@/components/QuickLog";
import { RatingLarge } from "@/components/Rating";
import { EmptyArchive, Section } from "@/components/Section";
import { byDay, tallyText } from "@/lib/diary";
import { average, formatLongDay, listText, pluralize, today } from "@/lib/format";
import { getDiary, getItems, tally, type DiaryEvent } from "@/lib/items";
import { creditLine, hrefOf, isScreen, logTarget, type Item } from "@/lib/kinds";
import { getLines, getPeople, isEmpty, roleText } from "@/lib/queries";
import { upNext } from "@/lib/watchlist";

/** Picks that change with the day, not with the reload. */
const dayNumber = () => Math.floor(Date.parse(today()) / 86_400_000);

/** The front page of the diary: what just happened, what is under way, what is worth going back to. */
export default function HomePage() {
  if (isEmpty()) return <EmptyArchive />;

  const items = getItems();
  const diary = getDiary();
  const latest = diary[0];
  const now = items.filter((i) => i.state === "now");
  const lines = getLines();
  const line = lines[dayNumber() % (lines.length || 1)];

  // What is still under way has its own list beside this one.
  const recent = byDay(diary.slice(1)).flatMap((d) => d.events).filter((e) => e.item.state !== "now").slice(0, 7);

  // Loved, and not just now: the shelf worth pointing back to.
  const loved = items.filter((i) => (i.rating ?? 0) >= 9 && i.id !== latest?.item.id && !recent.some((e) => e.item.id === i.id));
  const again = rotate(loved.sort((a, b) => a.id.localeCompare(b.id)), dayNumber() * 5, 10);

  const people = getPeople().filter((p) => p.total > 2).slice(0, 6);

  return (
    <>
      <h1 className="sr-only">Reel</h1>
      {latest && <Latest e={latest} line={lines.find((l) => l.source?.id === latest.item.id)?.text} />}

      <div className="mt-16 grid gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <Section title="Lately" action={{ href: "/diary", label: "Open the diary" }} className="">
          <DayList events={recent} />
        </Section>
        {now.length > 0 && (
          <Section title="In progress" action={now.length > SHOWN ? { href: "/library?state=now", label: `All ${now.length}` } : undefined} className="">
            <ul className="space-y-5">
              {[...now].sort(underway).slice(0, SHOWN).map((i) => <li key={i.id}><InProgress item={i} /></li>)}
            </ul>
          </Section>
        )}
      </div>

      {line && <div className="mt-24 sm:mt-28"><BigLine line={line} /><Link href="/quotes" className="link meta mt-5 inline-block">All {lines.length} lines</Link></div>}

      <Section title="Up next" action={{ href: "/watchlist", label: "Watchlist" }} className="mt-24">
        <Rail items={upNext(items).slice(0, 12)} />
      </Section>

      <Year diary={diary} />

      {again.length > 0 && (
        <Section title="Worth going back to" note="Things you gave a 9 or a 10" action={{ href: "/library?minRating=9&sort=rating", label: "See all" }} className="mt-24">
          <Rail items={again} />
        </Section>
      )}

      {people.length > 0 && (
        <Section title="People you keep meeting" action={{ href: "/people", label: "Everyone" }} className="mt-24">
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
            {people.map((p) => (
              <li key={p.slug}>
                <PersonRow name={p.name} slug={p.slug} photo={p.photo} size={60} detail={roleText(p)} />
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

const SHOWN = 6;
const underway = (a: Item, b: Item) => ["show", "film", "book", "article", "game"].indexOf(a.kind) - ["show", "film", "book", "article", "game"].indexOf(b.kind);

function rotate<T>(list: T[], by: number, take: number): T[] {
  const at = by % (list.length || 1);
  return [...list.slice(at), ...list.slice(0, at)].slice(0, take);
}

function Latest({ e, line }: { e: DiaryEvent; line?: string }) {
  const { item: i } = e;
  const words = e.note ?? (line ? `“${line}”` : null);
  return (
    <>
      <CoverLight src={i.cover} />
      <section aria-label="Latest entry" className="grid gap-6 pt-6 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:gap-10 sm:pt-14 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] lg:gap-14">
        <Link href={hrefOf(i)} tabIndex={-1} aria-hidden className="w-40 shadow-[var(--lift)] sm:w-full">
          <Cover title={i.title} src={i.cover} kind={i.kind} priority native sizes="(max-width: 640px) 160px, 288px" />
        </Link>
        <div className="flex min-w-0 flex-col justify-end">
          <p className="text-dim">
            {e.verb} {e.date === today() ? "today" : formatLongDay(e.date)}
          </p>
          <h2 className="title-hero mt-3"><Link href={hrefOf(i)} className="transition-colors hover:text-accent">{i.title}</Link></h2>
          <p className="mt-3 text-dim">{creditLine(i)}</p>
          {e.inCinema && (
            <p className="mt-1.5 flex items-center gap-2 text-dim">
              <FilmReel size={16} weight="fill" aria-hidden className="text-accent" />
              {e.venue ? <>At <Link href={`/cinemas/${e.venue.slug}`} className="link">{e.venue.name}</Link></> : "In a cinema"}
            </p>
          )}
          {words && <p className="words mt-5 line-clamp-5 max-w-[52ch] text-[1.1875rem]">{words}</p>}
          <div className="mt-7 flex flex-wrap items-end gap-x-8 gap-y-5">
            {i.rating !== null && <RatingLarge value={i.rating} />}
            <LogButton target={logTarget(i)}>{i.rating === null ? "Rate it" : i.excerpt ? "Update entry" : "Add a note"}</LogButton>
          </div>
        </div>
      </section>
    </>
  );
}

/** The year so far, in a sentence and in months. */
function Year({ diary }: { diary: DiaryEvent[] }) {
  const year = today().slice(0, 4);
  const mine = diary.filter((e) => e.date.startsWith(year));
  if (!mine.length) return null;
  const once = [...new Map(mine.map((e) => [e.item.id, e.item])).values()];
  const cinema = mine.filter((e) => e.inCinema).length;
  const mean = average(once.map((i) => i.rating));
  const genres = tally(once, (i) => i.genres).slice(0, 3);
  const directors = tally(once.filter((i) => isScreen(i.kind)), (i) => i.by).filter((d) => d.count > 1).slice(0, 2);

  const months = Array.from({ length: Number(today().slice(5, 7)) }, (_, n) => {
    const key = `${year}-${String(n + 1).padStart(2, "0")}`;
    return { key, name: new Date(+year, n).toLocaleDateString("en-GB", { month: "short" }), n: mine.filter((e) => e.date.startsWith(key)).length };
  });
  const first = months.findIndex((m) => m.n);
  const shown = months.slice(Math.max(0, Math.min(first, months.length - 6)));
  const top = Math.max(...shown.map((m) => m.n));

  return (
    <Section title={`${year} so far`} className="mt-24">
      <div className="grid items-end gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <p className="max-w-[44ch] text-[1.25rem] leading-relaxed text-dim [&_b]:font-medium [&_b]:text-text">
          You logged <b>{tallyText(mine)}</b>
          {cinema > 0 && <>, <b>{pluralize(cinema, "trip")}</b> to the cinema among them</>}.
          {genres.length > 0 && <> Mostly <b>{listText(genres.map((g) => g.name.toLowerCase()))}</b>.</>}
          {directors.length > 0 && <> You came back most often to <b>{listText(directors.map((d) => d.name))}</b>.</>}
          {mean !== null && <> The average rating was <b>{mean.toFixed(1)}</b>.</>}
        </p>
        <ol className="flex h-40 items-end gap-2" aria-label="Entries logged each month">
          {shown.map((m) => (
            <li key={m.key} className="h-full flex-1">
              <Link href={`/diary?year=${year}#m-${m.key}`} aria-label={`${m.name}, ${pluralize(m.n, "entry", "entries")}`} className="group flex h-full flex-col justify-end gap-1.5 text-center">
                <span className="text-sm tabular-nums text-dim">{m.n || ""}</span>
                <span className="rounded-t bg-line-strong transition-colors group-hover:bg-accent" style={{ height: `${m.n ? Math.max(4, (m.n / top) * 68) : 1}%` }} />
                <span className="label">{m.name}</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
