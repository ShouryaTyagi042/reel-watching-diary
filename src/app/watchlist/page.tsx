import Link from "next/link";
import { Check } from "@phosphor-icons/react/dist/ssr";
import { Card, Wall } from "@/components/Card";
import { FilterSearch, ParamSelect } from "@/components/Controls";
import { Cover } from "@/components/Cover";
import { PickOne } from "@/components/PickOne";
import { PosterFlight } from "@/components/PosterFlight";
import { LogButton } from "@/components/QuickLog";
import { Empty, EmptyArchive, PageHeader, Section } from "@/components/Section";
import { listText, pluralize } from "@/lib/format";
import { getItems, tally } from "@/lib/items";
import { countOf, hrefOf, isScreen, logTarget, type Item } from "@/lib/kinds";
import { matches } from "@/lib/library";
import { readParams, type SearchParams } from "@/lib/params";
import { isEmpty } from "@/lib/queries";
import { openSeries, startable, type Series } from "@/lib/watchlist";

export const metadata = { title: "Watchlist" };

const GROUPS = [
  { value: "series", label: "Series, then the rest" },
  { value: "added", label: "Recently added" },
  { value: "director", label: "By director" },
  { value: "genre", label: "By genre" },
  { value: "year", label: "Newest release" },
  { value: "title", label: "Title" },
];

export default async function WatchlistPage({ searchParams }: { searchParams: SearchParams }) {
  if (isEmpty()) return <EmptyArchive />;
  const sp = await readParams(searchParams);
  const items = getItems();
  const saved = items.filter((i) => i.state === "next" && isScreen(i.kind));
  const elsewhere = items.filter((i) => i.state === "next" && !isScreen(i.kind));
  const list = saved.filter((i) => matches(i, sp.q ?? "") && (!sp.genre || i.genres.some((g) => g.slug === sp.genre)));
  const filtered = list.length !== saved.length;
  const group = GROUPS.some((g) => g.value === sp.group) ? sp.group : "series";

  const kept = new Set(list.map((i) => i.id));
  const series = openSeries(items).map((s) => ({ ...s, all: s.all.filter((i) => i.state !== "next" || kept.has(i.id)) })).filter((s) => s.all.some((i) => kept.has(i.id)));
  const begun = series.filter((s) => s.seen > 0);
  const inSeries = new Set(series.flatMap((s) => s.all.map((i) => i.id)));

  return (
    <PosterFlight>
      <PageHeader title="Watchlist" action={<PickOne items={startable(items).filter((i) => kept.has(i.id))} />}>
        {listText([countOf(saved.filter((i) => i.kind === "film").length, "film"), ...(saved.some((i) => i.kind === "show") ? [countOf(saved.filter((i) => i.kind === "show").length, "show")] : [])])} waiting for a free evening.
      </PageHeader>

      <div data-fade className="mt-8 flex flex-wrap gap-2 sm:flex-nowrap">
        <FilterSearch label="Search the watchlist" className="max-sm:basis-full" />
        <ParamSelect name="genre" label="Genre" className="min-w-0 flex-1 sm:w-44 sm:flex-none"
          options={[{ value: "", label: "Any genre" }, ...tally(saved, (i) => i.genres).map((g) => ({ value: g.slug, label: `${g.name} (${g.count})` }))]} />
        <ParamSelect name="group" label="Arrange by" fallback="series" options={GROUPS} className="min-w-0 flex-1 sm:w-52 sm:flex-none" />
      </div>

      {list.length === 0 ? (
        <Empty title={filtered ? "Nothing matches" : "The watchlist is clear"} action={filtered ? <Link href="/watchlist" className="btn">Clear search and filters</Link> : <Link href="/add?status=next" className="btn btn-primary">Add something</Link>}>
          {filtered ? "Nothing saved fits that." : "Films and shows you save for later wait here."}
        </Empty>
      ) : group === "series" ? (
        <>
          {begun.length > 0 && (
            <Section title="Finish what you started" className="mt-12">
              <ul className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,24rem),1fr))]">{begun.map((s) => <li key={s.name}><Begun series={s} /></li>)}</ul>
            </Section>
          )}
          <Section title="On their own" note={pluralize(list.filter((i) => !inSeries.has(i.id)).length, "title")} className="mt-14">
            <Wall items={list.filter((i) => !inSeries.has(i.id))} priority={begun.length ? 0 : 8} />
          </Section>
          {series.length > begun.length && (
            <Section title="Series to start" note="In the order they came out" className="mt-16">
              <ul className="grid gap-x-12 gap-y-10 xl:grid-cols-2">
                {series.filter((s) => !s.seen).map((s) => <li key={s.name} className="min-w-0"><Row title={s.name} items={s.all} /></li>)}
              </ul>
            </Section>
          )}
        </>
      ) : group === "director" || group === "genre" ? (
        <Grouped items={list} by={group} />
      ) : (
        <div className="mt-12"><Wall items={[...list].sort(ORDER[group])} priority={8} /></div>
      )}

      {elsewhere.length > 0 && !filtered && (
        <Section title="Also saved for later" note="To read and to play" className="mt-16"><Wall items={elsewhere} /></Section>
      )}
    </PosterFlight>
  );
}

const ORDER: Record<string, (a: Item, b: Item) => number> = {
  added: (a, b) => (b.touched ?? "").localeCompare(a.touched ?? ""),
  year: (a, b) => (b.year ?? 0) - (a.year ?? 0),
  title: (a, b) => a.title.localeCompare(b.title),
};

/** A series part-way through: where you are in it, and the one to watch next. */
function Begun({ series: s }: { series: Series }) {
  return (
    <article className="panel flex gap-5 p-4 sm:p-5">
      <Link href={hrefOf(s.next)} tabIndex={-1} aria-hidden className="w-24 shrink-0 sm:w-28"><Cover title={s.next.title} src={s.next.cover} kind={s.next.kind} sizes="112px" /></Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="meta">Next in {s.name}</p>
        <h3 className="display mt-1.5 text-2xl"><Link href={hrefOf(s.next)} className="transition-colors hover:text-accent">{s.next.title}</Link></h3>
        <p className="meta mt-1.5">You have seen {s.seen} of {s.all.length}</p>
        <span aria-hidden className="mt-3 flex max-w-56 gap-1">
          {s.all.map((i) => <span key={i.id} className={`h-1 flex-1 rounded-full ${i.state === "done" ? "bg-accent" : "bg-line-strong"}`} />)}
        </span>
        <div className="mt-auto pt-4"><LogButton target={logTarget(s.next)}><Check size={15} weight="bold" aria-hidden /> Watched it</LogButton></div>
      </div>
    </article>
  );
}

function Row({ title, items, href }: { title: string; items: Item[]; href?: string }) {
  return (
    <>
      <h3 className="mb-3 flex items-baseline justify-between gap-4 font-medium">
        {href ? <Link href={href} className="transition-colors hover:text-accent">{title}</Link> : title}
        <span className="meta font-normal">{pluralize(items.length, "title")}</span>
      </h3>
      <ul className="rail gap-3 sm:gap-4">
        {items.map((i) => <li key={i.id} className="w-[6.75rem] sm:w-[7.75rem]"><Card item={i} detail={i.year ? `${i.year}` : ""} sizes="124px" /></li>)}
      </ul>
    </>
  );
}

function Grouped({ items, by }: { items: Item[]; by: "director" | "genre" }) {
  const pick = (i: Item) => (by === "director" ? i.by : i.genres);
  const groups = tally(items, pick);
  // Fifty rows of one film each is not a grouping. The singles go together at the end.
  const real = groups.filter((g) => g.count > 1);
  const placed = new Set(real.map((g) => g.slug));
  const rest = items.filter((i) => !pick(i).some((r) => placed.has(r.slug)));
  return (
    <div className="mt-12">
      <ul className="grid gap-x-12 gap-y-10 xl:grid-cols-2">
        {real.map((g) => (
          <li key={g.slug} className="min-w-0">
            <Row title={g.name} href={`/${by === "director" ? "people" : "genres"}/${g.slug}`} items={items.filter((i) => pick(i).some((r) => r.slug === g.slug))} />
          </li>
        ))}
      </ul>
      {rest.length > 0 && <Section title={by === "director" ? "One each from other directors" : "Everything else"}><Wall items={rest} /></Section>}
    </div>
  );
}
