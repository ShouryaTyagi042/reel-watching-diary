import Link from "next/link";
import { Wall } from "@/components/Card";
import { FilterSearch, ParamSelect } from "@/components/Controls";
import { Cover } from "@/components/Cover";
import { PosterFlight } from "@/components/PosterFlight";
import { LogButton } from "@/components/QuickLog";
import { Empty, PageHeader, Section } from "@/components/Section";
import { isAdmin } from "@/lib/auth";
import { pluralize } from "@/lib/format";
import { byRating, byRecent, getItems } from "@/lib/items";
import { hoursText, hrefOf, logTarget, type Item } from "@/lib/kinds";
import { matches } from "@/lib/library";
import { readParams, type SearchParams } from "@/lib/params";
import { getCompanies } from "@/lib/queries";

export const metadata = { title: "Games" };

const SORTS: Record<string, { label: string; cmp: (a: Item, b: Item) => number }> = {
  recent: { label: "Recently updated", cmp: byRecent },
  hours: { label: "Most played", cmp: (a, b) => (b.hours ?? -1) - (a.hours ?? -1) },
  rating: { label: "Highest rated", cmp: byRating },
  newest: { label: "Newest release", cmp: (a, b) => (b.year ?? 0) - (a.year ?? 0) },
  title: { label: "Title", cmp: (a, b) => a.title.localeCompare(b.title) },
};

export default async function GamesPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await readParams(searchParams);
  const admin = await isAdmin();
  const all = getItems().filter((i) => i.kind === "game");
  if (!all.length) {
    return <><PageHeader title="Games" /><Empty title="No games yet" action={admin && <Link href="/add?type=game" className="btn btn-primary">Add a game</Link>}>Games you play, finish or give up on are kept here.</Empty></>;
  }
  const sort = SORTS[sp.sort ?? ""] ? sp.sort : "recent";
  const list = all.filter((i) => matches(i, sp.q ?? "")).sort(SORTS[sort].cmp);
  const hours = all.reduce((n, i) => n + (i.hours ?? 0), 0);
  const searching = !!sp.q;
  const playing = list.filter((i) => i.state === "now");
  const most = all.filter((i) => i.hours).sort((a, b) => b.hours! - a.hours!).slice(0, 8);
  const shelves: [string, Item[]][] = [
    ["Completed", list.filter((i) => i.state === "done" && i.status)],
    ["Played", list.filter((i) => i.state === "done" && !i.status)],
    ["Abandoned", list.filter((i) => i.state === "left")],
    ["To play", list.filter((i) => i.state === "next")],
  ];

  return (
    <PosterFlight>
      <PageHeader title="Games" action={admin && <Link href="/add?type=game" className="btn">Add a game</Link>}>
        {pluralize(all.length, "game")}{hours > 0 && <> and {Math.round(hours).toLocaleString("en-GB")} hours</>}.
      </PageHeader>
      <div data-fade className="mt-8 flex flex-wrap gap-2 sm:flex-nowrap">
        <FilterSearch label="Search games, studios and series" className="max-sm:basis-full" />
        <ParamSelect name="sort" label="Sort by" fallback="recent" className="w-full sm:w-52" options={Object.entries(SORTS).map(([value, s]) => ({ value, label: s.label }))} />
      </div>

      {list.length === 0 && <Empty title="Nothing matches" action={<Link href="/games" className="btn">Clear search</Link>}>No game matches “{sp.q}”.</Empty>}

      {playing.length > 0 && (
        <Section title="Playing now" className="mt-12">
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {playing.map((i) => (
              <li key={i.id} className="panel flex gap-4 p-3.5">
                <Link href={hrefOf(i)} data-tile="" tabIndex={-1} aria-hidden className="w-24 shrink-0"><Cover title={i.title} src={i.cover} kind="game" native sizes="96px" /></Link>
                <div className="flex min-w-0 flex-1 flex-col py-1">
                  <h3 className="line-clamp-2 font-medium leading-snug"><Link href={hrefOf(i)} className="transition-colors hover:text-accent">{i.title}</Link></h3>
                  <p className="meta mt-1 line-clamp-1">{i.by[0]?.name}</p>
                  <div className="mt-auto flex items-end justify-between gap-2">
                    <p>{i.hours ? <><span className="display text-2xl tabular-nums">{i.hours}</span> <span className="meta">hours</span></> : <span className="meta">No playtime yet</span>}</p>
                    <LogButton target={logTarget(i)} className="btn btn-plain -mb-1.5 -mr-1 min-h-9 px-2.5">Update</LogButton>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {most.length > 2 && !searching && (
        <Section title="Where the hours went" className="mt-16">
          <ol className="max-w-4xl space-y-1">
            {most.map((i) => (
              <li key={i.id}>
                <Link href={hrefOf(i)} className="group grid grid-cols-[minmax(0,1fr)_4.5rem] items-center gap-x-4 rounded-control py-1.5 sm:grid-cols-[14rem_minmax(0,1fr)_4.5rem]">
                  <span className="truncate transition-colors group-hover:text-accent">{i.title}</span>
                  <span aria-hidden className="h-2 rounded-full bg-line-strong transition-colors group-hover:bg-accent max-sm:order-last max-sm:col-span-2 max-sm:mt-1" style={{ width: `${Math.max(1, (i.hours! / most[0].hours!) * 100)}%` }} />
                  <span className="meta text-right tabular-nums">{hoursText(i.hours)!.replace("hours", "h").replace("hour", "h")}</span>
                </Link>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {shelves.map(([title, items]) => items.length > 0 && (
        <Section key={title} title={title} note={pluralize(items.length, "game")} className="mt-16"><Wall items={items} native /></Section>
      ))}

      {!searching && (
        <Section title="Studios and publishers" className="mt-16">
          <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {getCompanies().map((c) => (
              <li key={c.slug}><Link href={`/games/companies/${c.slug}`} className="group flex min-h-10 items-center justify-between gap-4">
                <span className="truncate transition-colors group-hover:text-accent">{c.name}</span><span className="meta tabular-nums">{c.games.length}</span>
              </Link></li>
            ))}
          </ul>
        </Section>
      )}
    </PosterFlight>
  );
}
