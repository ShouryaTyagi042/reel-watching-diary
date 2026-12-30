import Link from "next/link";
import { Cards, Rows, SquaresFour, X } from "@phosphor-icons/react/dist/ssr";
import { Card, Wall } from "@/components/Card";
import { FilterPanel, FilterSearch, ParamSelect, type FilterOptions } from "@/components/Controls";
import { ListRows } from "@/components/ListRows";
import { PosterFlight } from "@/components/PosterFlight";
import { Empty, EmptyArchive, PageHeader } from "@/components/Section";
import { Tabs } from "@/components/Tabs";
import { pluralize, yearOf } from "@/lib/format";
import { getItems, tally } from "@/lib/items";
import { applyLibraryQuery, readLibraryQuery, SORTS, STATES, TYPES, type TypeKey } from "@/lib/library";
import { readParams, withParams, type SearchParams } from "@/lib/params";
import { isEmpty } from "@/lib/queries";
import type { Item, Kind, State } from "@/lib/kinds";

export const metadata = { title: "Library" };

const PER_PAGE = 60;
const VIEWS = [
  { key: "grid", label: "Covers", icon: SquaresFour },
  { key: "list", label: "List", icon: Rows },
  { key: "carousel", label: "One at a time", icon: Cards },
];
/** The tabs, in full. Films and shows part company only once one of them is chosen. */
const TAB_KEYS: TypeKey[] = ["screen", "books", "games", "articles"];

export default async function LibraryPage({ searchParams }: { searchParams: SearchParams }) {
  if (isEmpty()) return <EmptyArchive />;
  const sp = await readParams(searchParams);
  const f = readLibraryQuery(sp);
  const items = getItems();
  const found = applyLibraryQuery(items, f);
  const view = VIEWS.some((v) => v.key === sp.view) ? sp.view : "grid";

  const to = (change: Record<string, string | undefined>) => withParams("/library", sp, { page: undefined, ...change });
  const pages = Math.max(1, Math.ceil(found.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1));
  const shown = found.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const kinds = f.type ? (TYPES[f.type].kinds as readonly Kind[]) : null;
  const ofType = items.filter((i) => !kinds || kinds.includes(i.kind));
  const held = ofType.filter((i) => i.state !== "next");
  const screen = f.type === "screen" || f.type === "films" || f.type === "shows";
  const states = (Object.keys(STATES) as State[]).filter((s) => ofType.some((i) => i.state === s));

  const active = activeFilters(f, sp, ofType);
  const title = f.type ? TYPES[f.type].label : "Library";

  return (
    <PosterFlight>
      <PageHeader title={title} action={
        <div className="flex gap-1 rounded-control bg-surface p-1">
          {VIEWS.map((v) => (
            <Link key={v.key} href={to({ view: v.key === "grid" ? undefined : v.key })} scroll={false} aria-label={v.label} title={v.label}
              aria-current={view === v.key ? "page" : undefined}
              className={`grid h-9 w-10 place-items-center rounded-md transition-colors ${view === v.key ? "bg-surface-2 text-text" : "text-faint hover:text-text"}`}>
              <v.icon size={18} weight={view === v.key ? "fill" : "regular"} />
            </Link>
          ))}
        </div>
      }>
        {f.type ? pluralize(held.length, "entry", "entries") : `${held.length} things watched, read and played`}
        {f.state === null && ofType.length > held.length && <>, and {ofType.length - held.length} saved for later</>}.
      </PageHeader>

      <div data-fade className="mt-8 space-y-4">
        <Tabs label="Type" tabs={[
          { href: to({ type: undefined, format: undefined }), label: "Everything", on: !f.type },
          ...TAB_KEYS.map((k) => ({ href: to({ type: k, format: undefined }), label: TYPES[k].label, on: f.type === k })),
          ...(screen ? (["films", "shows"] as const).map((k) => ({ href: to({ type: k, format: undefined }), label: `Only ${k}`, on: f.type === k })) : []),
        ]} />
        <div className="flex flex-wrap gap-2 sm:flex-nowrap">
          <FilterSearch label="Search titles, makers and series" />
          <FilterPanel options={filterOptions(ofType)} active={active.length} />
          <ParamSelect name="sort" label="Sort by" fallback="recent" className="w-full sm:w-60"
            options={Object.entries(SORTS).map(([value, s]) => ({ value, label: s.label }))} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Tabs label="Status" className="max-sm:w-[calc(100%+2rem)]" tabs={[
            { href: to({ state: undefined, status: undefined }), label: "In the library", on: !f.state },
            ...states.map((s) => ({ href: to({ state: s, status: undefined }), label: STATES[s], on: f.state === s })),
          ]} />
          {active.map((a) => (
            <Link key={a.label} href={to(a.clear)} scroll={false} className="chip !bg-accent-quiet !text-text">
              {a.label} <X size={12} weight="bold" aria-hidden /><span className="sr-only">Remove filter</span>
            </Link>
          ))}
        </div>
      </div>

      {(f.q || f.state || active.length > 0) && found.length > 0 && (
        <p role="status" className="meta mt-6">{pluralize(found.length, "match", "matches")}</p>
      )}

      <div className="mt-8">
        {found.length === 0 ? (
          <Empty title="Nothing matches" action={<Link href={withParams("/library", {}, { type: f.type ?? undefined })} className="btn">Clear search and filters</Link>}>
            {f.q ? `Nothing in ${f.type ? title.toLowerCase() : "the library"} matches “${f.q}” with these filters.` : "Try removing a filter."}
          </Empty>
        ) : view === "list" ? <ListRows items={shown} />
          : view === "carousel" ? <Carousel items={shown} />
          : <Wall items={shown} native={f.type === "games"} priority={8} />}
      </div>

      {pages > 1 && (
        <nav aria-label="Pages" data-fade className="mt-14 flex items-center justify-center gap-3">
          <PageLink href={to({ page: page > 2 ? `${page - 1}` : undefined })} off={page === 1}>Previous</PageLink>
          <span className="meta tabular-nums">Page {page} of {pages}</span>
          <PageLink href={to({ page: `${page + 1}` })} off={page === pages}>Next</PageLink>
        </nav>
      )}
    </PosterFlight>
  );
}

function PageLink({ href, off, children }: { href: string; off: boolean; children: string }) {
  return off ? <span aria-disabled="true" className="btn">{children}</span> : <Link href={href} className="btn">{children}</Link>;
}

/** Covers at a size worth looking at, one after another. Arrow keys, a swipe or a scroll all move it. */
function Carousel({ items }: { items: Item[] }) {
  return (
    <ul className="rail gap-5 pb-4 sm:gap-8">
      {items.map((i, n) => (
        <li key={i.id} className="w-[62vw] !snap-center sm:w-[19rem]"><Card item={i} priority={n < 4} sizes="(max-width: 640px) 62vw, 304px" /></li>
      ))}
    </ul>
  );
}

function filterOptions(items: Item[]): FilterOptions {
  const years = items.map((i) => i.year).filter((y): y is number => y !== null);
  const option = (t: { slug: string; name: string }) => ({ value: t.slug, label: t.name });
  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
  return {
    genres: tally(items, (i) => i.genres).sort(byName).map(option),
    by: tally(items, (i) => i.by).sort(byName).map(option),
    years: [...new Set(items.filter((i) => i.state !== "next").map((i) => yearOf(i.date)))].filter((y) => y !== null).sort((a, b) => b - a).map((y) => ({ value: `${y}`, label: `${y}` })),
    release: years.length ? [Math.min(...years), Math.max(...years)] : null,
    cinema: items.some((i) => i.inCinema),
  };
}

/** The filters in force, in words, each with what removes it. */
function activeFilters(f: ReturnType<typeof readLibraryQuery>, sp: Record<string, string>, items: Item[]) {
  const name = (pick: (i: Item) => { slug: string; name: string }[], slug: string) => items.flatMap(pick).find((r) => r.slug === slug)?.name ?? slug;
  const out: { label: string; clear: Record<string, undefined> }[] = [];
  if (f.genre) out.push({ label: name((i) => i.genres, f.genre), clear: { genre: undefined } });
  if (f.by) out.push({ label: name((i) => i.by, f.by), clear: { by: undefined, director: undefined } });
  if (f.minRating !== null) out.push({ label: `${f.minRating} or higher`, clear: { minRating: undefined } });
  if (f.from !== null || f.to !== null) {
    out.push({ label: f.from !== null && f.to !== null ? `Released ${f.from} to ${f.to}` : f.from !== null ? `Released from ${f.from}` : `Released up to ${f.to}`, clear: { releaseFrom: undefined, releaseTo: undefined } });
  }
  if (f.logYear !== null) out.push({ label: `Diary of ${f.logYear}`, clear: { logYear: undefined } });
  if (f.cinema && sp.cinema) out.push({ label: "Seen in a cinema", clear: { cinema: undefined } });
  return out;
}
