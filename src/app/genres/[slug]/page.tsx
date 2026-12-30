import Link from "next/link";
import { notFound } from "next/navigation";
import { Rail, Wall } from "@/components/Card";
import { CoverLight } from "@/components/CoverLight";
import { PosterFlight } from "@/components/PosterFlight";
import { Empty, PageHeader, Section } from "@/components/Section";
import { Tabs } from "@/components/Tabs";
import { average, listText, pluralize } from "@/lib/format";
import { byRating, getItems, tally } from "@/lib/items";
import { KINDS, type Item, type Kind } from "@/lib/kinds";
import { readParams, withParams, type SearchParams } from "@/lib/params";
import { genreExists } from "@/lib/queries";

type Props = { params: Promise<{ slug: string }>; searchParams: SearchParams };
const nameOf = (slug: string) => getItems().flatMap((i) => i.genres).find((g) => g.slug === slug)?.name ?? genreExists(slug);

export async function generateMetadata({ params }: Props) {
  return { title: nameOf((await params).slug) ?? "Not found" };
}

export default async function GenrePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const name = nameOf(slug);
  if (!name) notFound();
  const sp = await readParams(searchParams);
  const all = getItems().filter((i) => i.genres.some((g) => g.slug === slug));
  if (!all.length) return <><PageHeader title={name} /><Empty title="Nothing here yet">Nothing in the archive is marked as {name.toLowerCase()}.</Empty></>;

  const kinds = (Object.keys(KINDS) as Kind[]).filter((k) => all.some((i) => i.kind === k));
  const kind = kinds.find((k) => k === sp.type) ?? null;
  const list = kind ? all.filter((i) => i.kind === kind) : all;
  const done = list.filter((i) => i.state !== "next").sort(byRating);
  const next = list.filter((i) => i.state === "next");

  const rated = done.filter((i) => i.rating !== null);
  const mean = average(rated.map((i) => i.rating));
  const usual = average(getItems().filter((i) => i.state !== "next").map((i) => i.rating));
  const gap = mean !== null && usual !== null ? mean - usual : 0;
  const makers = tally(done, (i: Item) => i.by).filter((m) => m.count > 1).slice(0, 3);
  const near = tally(all, (i) => i.genres).filter((g) => g.slug !== slug && g.count > 1).slice(0, 8);

  return (
    <PosterFlight>
      <CoverLight src={done.find((i) => i.cover)?.cover ?? next[0]?.cover} />
      <PageHeader title={name}>
        {pluralize(done.length, "entry", "entries")}{next.length > 0 && ` and ${next.length} saved for later`}.
        {mean !== null && rated.length > 2 && <> You rate it {mean.toFixed(1)} on average{Math.abs(gap) >= 0.3 && <>, {gap > 0 ? "higher" : "lower"} than your usual {usual!.toFixed(1)}</>}.</>}
        {makers.length > 0 && <> Mostly from {listText(makers.map((m) => m.name))}.</>}
      </PageHeader>
      <div data-fade className="mt-6 space-y-6">
        {near.length > 0 && <p className="meta">Often together with {near.map((g, i) => <span key={g.slug}>{i > 0 && (i === near.length - 1 ? " and " : ", ")}<Link href={`/genres/${g.slug}`} className="link">{g.name}</Link></span>)}</p>}
        {kinds.length > 1 && <Tabs label="Kind" tabs={[
          { href: withParams(`/genres/${slug}`, sp, { type: undefined }), label: "Everything", on: !kind },
          ...kinds.map((k) => ({ href: withParams(`/genres/${slug}`, sp, { type: k }), label: KINDS[k].many[0].toUpperCase() + KINDS[k].many.slice(1), on: kind === k, count: all.filter((i) => i.kind === k).length })),
        ]} />}
      </div>
      {done.length > 0 && <Section title="Best first" className="mt-12"><Wall items={done} priority={8} /></Section>}
      {next.length > 0 && <Section title="Saved for later" className="mt-16">{done.length ? <Rail items={next} /> : <Wall items={next} />}</Section>}
    </PosterFlight>
  );
}
