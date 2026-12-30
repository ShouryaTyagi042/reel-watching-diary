import Link from "next/link";
import { ParamSelect } from "@/components/Controls";
import { Cover } from "@/components/Cover";
import { EmptyArchive, PageHeader, Section } from "@/components/Section";
import { average, listText, pluralize } from "@/lib/format";
import { byRating, getItems, tally } from "@/lib/items";
import { readParams, type SearchParams } from "@/lib/params";
import { getUnusedGenres, isEmpty } from "@/lib/queries";

export const metadata = { title: "Genres" };

/** Fewer ratings than this and an average says more about one film than about taste. */
const ENOUGH = 3;

export default async function GenresPage({ searchParams }: { searchParams: SearchParams }) {
  if (isEmpty()) return <EmptyArchive />;
  const sort = (await readParams(searchParams)).sort ?? "count";
  const items = getItems();
  const overall = average(items.filter((i) => i.state !== "next").map((i) => i.rating));

  const genres = tally(items, (i) => i.genres).map((g) => {
    const mine = items.filter((i) => i.genres.some((x) => x.slug === g.slug));
    const done = mine.filter((i) => i.state !== "next");
    const rated = done.filter((i) => i.rating !== null);
    return { ...g, done: done.length, saved: mine.length - done.length, mean: rated.length >= ENOUGH ? average(rated.map((i) => i.rating)) : null,
      covers: [...done, ...mine.filter((i) => i.state === "next")].filter((i) => i.cover).sort((a, b) => Number(a.state === "next") - Number(b.state === "next") || byRating(a, b)).slice(0, 4) };
  }).sort((a, b) => sort === "rating" ? (b.mean ?? -1) - (a.mean ?? -1) : sort === "title" ? a.name.localeCompare(b.name) : b.done - a.done || b.saved - a.saved);

  const big = genres.filter((g) => g.count > 2);
  const small = genres.filter((g) => g.count <= 2);
  const favoured = [...big].filter((g) => g.mean !== null).sort((a, b) => b.mean! - a.mean!);
  const unused = getUnusedGenres();

  return (
    <>
      <PageHeader title="Genres" action={
        <ParamSelect name="sort" label="Sort by" fallback="count" className="w-48" options={[{ value: "count", label: "Most logged" }, { value: "rating", label: "Highest rated" }, { value: "title", label: "Name" }]} />
      }>
        {favoured.length > 2 && overall !== null && <>You rate {listText(favoured.slice(0, 2).map((g) => g.name.toLowerCase()))} highest, and {favoured.at(-1)!.name.toLowerCase()} lowest. Your average for everything is {overall.toFixed(1)}.</>}
      </PageHeader>

      <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
        {big.map((g) => (
          <li key={g.slug}>
            <Link href={`/genres/${g.slug}`} className="group block">
              <span className="grid grid-cols-4 gap-1.5" aria-hidden>
                {g.covers.map((i) => <Cover key={i.id} title={i.title} src={i.cover} kind={i.kind} sizes="96px" className={i.state === "next" ? "opacity-50" : ""} />)}
              </span>
              <span className="mt-3 flex items-baseline justify-between gap-4">
                <span className="title-section transition-colors group-hover:text-accent">{g.name}</span>
                {g.mean !== null && <span className="data text-sm">{g.mean.toFixed(1)} <span className="text-faint">average</span></span>}
              </span>
              <span className="meta mt-0.5 block">{[g.done && pluralize(g.done, "entry", "entries"), g.saved && `${g.saved} saved for later`].filter(Boolean).join(", ")}</span>
            </Link>
          </li>
        ))}
      </ul>

      {small.length > 0 && (
        <Section title="Only once or twice" className="mt-16">
          <ul className="flex flex-wrap gap-2">{small.map((g) => <li key={g.slug}><Link href={`/genres/${g.slug}`} className="chip">{g.name} <span className="opacity-60">{g.count}</span></Link></li>)}</ul>
        </Section>
      )}
      {unused.length > 0 && <p className="meta mt-10 max-w-[80ch]">Nothing yet in {listText(unused)}.</p>}
    </>
  );
}
