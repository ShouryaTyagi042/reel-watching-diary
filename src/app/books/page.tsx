import Link from "next/link";
import { Wall } from "@/components/Card";
import { FilterSearch } from "@/components/Controls";
import { Cover } from "@/components/Cover";
import { PosterFlight } from "@/components/PosterFlight";
import { LogButton } from "@/components/QuickLog";
import { Empty, PageHeader, Section } from "@/components/Section";
import { isAdmin } from "@/lib/auth";
import { listText, pluralize } from "@/lib/format";
import { getItems, tally } from "@/lib/items";
import { hrefOf, logTarget, type Item } from "@/lib/kinds";
import { matches } from "@/lib/library";
import { readParams, type SearchParams } from "@/lib/params";

export const metadata = { title: "Books" };

export default async function BooksPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await readParams(searchParams);
  const admin = await isAdmin();
  const all = getItems().filter((i) => i.kind === "book");
  if (!all.length) {
    return <><PageHeader title="Books" /><Empty title="No books yet" action={admin && <Link href="/add?type=book" className="btn btn-primary">Add a book</Link>}>What you are reading, have read and mean to read is kept here.</Empty></>;
  }
  const list = all.filter((i) => matches(i, sp.q ?? ""));
  const reading = list.filter((i) => i.state === "now");
  const finished = list.filter((i) => i.state === "done").sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  const next = list.filter((i) => i.state === "next");
  // Years only for books whose finish is known; the rest would claim a year they were merely typed in.
  const years = [...new Set(finished.filter((i) => i.dated).map((i) => i.date!.slice(0, 4)))];
  const undated = finished.filter((i) => !i.dated);

  return (
    <PosterFlight>
      <PageHeader title="Books" action={admin && <Link href="/add?type=book" className="btn">Add a book</Link>}>
        {listText([`${all.filter((i) => i.state === "done").length} finished`, ...(reading.length ? [`${reading.length} on the go`] : []), ...(next.length ? [`${next.length} waiting`] : [])])}.
      </PageHeader>
      <div data-fade className="mt-8 flex max-w-xl"><FilterSearch label="Search books and authors" /></div>
      {list.length === 0 && <Empty title="Nothing matches" action={<Link href="/books" className="btn">Clear search</Link>}>No book matches “{sp.q}”.</Empty>}

      {reading.length > 0 && (
        <Section title="Reading now" className="mt-12">
          <ul className="grid gap-x-10 gap-y-10 lg:grid-cols-2">{reading.map((i) => <li key={i.id}><Reading item={i} /></li>)}</ul>
        </Section>
      )}
      {years.map((y) => (
        <Section key={y} title={`Finished in ${y}`} className="mt-16"><Wall items={finished.filter((i) => i.dated && i.date!.startsWith(y))} /></Section>
      ))}
      {undated.length > 0 && <Section title="Finished" note={years.length ? "On a day not recorded" : pluralize(undated.length, "book")} className="mt-16"><Wall items={undated} /></Section>}
      {next.length > 0 && <Section title="To read" className="mt-16"><Wall items={next} /></Section>}

      {!sp.q && (
        <Section title="Authors" className="mt-16">
          <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {tally(all, (i) => i.by).map((a) => (
              <li key={a.slug}><Link href={`/people/${a.slug}`} className="group flex min-h-10 items-center justify-between gap-4">
                <span className="truncate transition-colors group-hover:text-accent">{a.name}</span><span className="meta">{pluralize(a.count, "book")}</span>
              </Link></li>
            ))}
          </ul>
        </Section>
      )}
    </PosterFlight>
  );
}

/** An open book: how far in, and what was last written about it. */
function Reading({ item: i }: { item: Item }) {
  const share = i.page && i.pages ? Math.min(100, Math.round((i.page / i.pages) * 100)) : null;
  return (
    <article className="flex gap-5 sm:gap-7">
      <Link href={hrefOf(i)} data-tile="" tabIndex={-1} aria-hidden className="w-28 shrink-0 self-start shadow-[var(--lift)] sm:w-36"><Cover title={i.title} src={i.cover} kind="book" by={i.by[0]?.name} sizes="144px" priority /></Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="display text-[1.625rem]"><Link href={hrefOf(i)} className="transition-colors hover:text-accent">{i.title}</Link></h3>
        <p className="mt-1.5 text-dim">{i.by.map((a) => a.name).join(", ")}</p>
        {(i.excerpt ?? i.summary) && <p className="words mt-3 line-clamp-3 text-dim">{i.excerpt ?? i.summary}</p>}
        <div className="mt-auto pt-4">
          {share !== null && <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-line-strong"><div className="h-full rounded-full bg-accent" style={{ width: `${share}%` }} /></div>}
          <div className="flex items-center justify-between gap-3">
            <p className="meta">{i.page ? `Page ${i.page}${i.pages ? ` of ${i.pages}, ${share}%` : ""}` : "No page marked yet"}</p>
            <LogButton target={logTarget(i)} className="btn min-h-9 px-3">Update</LogButton>
          </div>
        </div>
      </div>
    </article>
  );
}
