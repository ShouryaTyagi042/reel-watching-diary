import Link from "next/link";
import { FilterSearch } from "@/components/Controls";
import { Cover } from "@/components/Cover";
import { AddLine, Lines } from "@/components/Lines";
import { Empty, PageHeader } from "@/components/Section";
import { Tabs } from "@/components/Tabs";
import { isAdmin } from "@/lib/auth";
import { pluralize } from "@/lib/format";
import { getItems } from "@/lib/items";
import { creditLine, hrefOf, type Item } from "@/lib/kinds";
import { matchesName } from "@/lib/library";
import { readParams, withParams, type SearchParams } from "@/lib/params";
import { getLines, getPeople, type Line } from "@/lib/queries";

export const metadata = { title: "Lines" };

export default async function LinesPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await readParams(searchParams);
  const admin = await isAdmin();
  const all = getLines();
  const sources = admin ? getItems().map((i) => ({ kind: i.kind, slug: i.slug, title: i.title })) : undefined;
  const add = <AddLine sources={sources} className="btn" />;
  if (!all.length) return <><PageHeader title="Lines" /><Empty title="No lines kept yet" action={add}>The things people said that you wanted to hold on to.</Empty></>;

  const favourites = all.filter((l) => l.favorite);
  const only = sp.show === "favourites" && favourites.length > 0;
  const list = (only ? favourites : all).filter((l) => matchesName(`${l.text} ${l.saidBy ?? ""} ${l.source?.title ?? ""} ${l.source?.by.map((b) => b.name).join(" ") ?? ""}`, sp.q ?? ""));

  // Together with whatever they came from, in the order those were last added to.
  const groups = new Map<string, { source: Item | null; lines: Line[] }>();
  for (const l of list) {
    const key = l.source?.id ?? "";
    const g = groups.get(key) ?? { source: l.source, lines: [] };
    g.lines.push(l);
    groups.set(key, g);
  }
  const people = getPeople().filter((p) => list.some((l) => l.saidBy === p.name)).map(({ name, slug }) => ({ name, slug }));

  return (
    <>
      <PageHeader title="Lines" action={add}>{pluralize(all.length, "thing")} worth remembering, in the words they were said.</PageHeader>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex w-full max-w-xl"><FilterSearch label="Search lines, speakers and titles" /></div>
        {favourites.length > 0 && <Tabs label="Show" tabs={[
          { href: withParams("/quotes", sp, { show: undefined }), label: "All", on: !only },
          { href: withParams("/quotes", sp, { show: "favourites" }), label: "Favourites", on: only, count: favourites.length },
        ]} />}
      </div>

      {list.length === 0 && <Empty title="Nothing matches" action={<Link href="/quotes" className="btn">Show every line</Link>}>No line matches “{sp.q}”.</Empty>}
      {[...groups.values()].map(({ source, lines }) => (
        <section key={source?.id ?? "none"} className="mt-14 grid gap-x-12 gap-y-6 border-t border-line pt-10 first-of-type:border-t-0 first-of-type:pt-2 md:grid-cols-[14rem_minmax(0,1fr)]">
          <div className="flex gap-4 md:sticky md:top-10 md:block md:self-start">
            {source ? (
              <>
                {source.kind !== "article" && <Link href={hrefOf(source)} tabIndex={-1} aria-hidden className="block w-14 shrink-0 md:w-24"><Cover title={source.title} src={source.cover} kind={source.kind} sizes="96px" /></Link>}
                <div className="min-w-0 md:mt-3">
                  <h2 className="font-medium leading-snug"><Link href={hrefOf(source)} className="transition-colors hover:text-accent">{source.title}</Link></h2>
                  <p className="meta mt-0.5">{creditLine(source)}</p>
                </div>
              </>
            ) : <h2 className="meta">Not tied to anything</h2>}
          </div>
          <Lines lines={lines.map(({ id, text, saidBy, note, favorite }) => ({ id, text, saidBy, note, favorite }))} people={people} />
        </section>
      ))}
    </>
  );
}
