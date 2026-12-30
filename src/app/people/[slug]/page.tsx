import { notFound } from "next/navigation";
import { Card } from "@/components/Card";
import { CoverLight } from "@/components/CoverLight";
import { Face, PersonRow } from "@/components/Face";
import { Section } from "@/components/Section";
import { average, listText, pluralize } from "@/lib/format";
import { byRating } from "@/lib/items";
import type { Item } from "@/lib/kinds";
import { getLines, getPersonBySlug } from "@/lib/queries";
import { Lines } from "@/components/Lines";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return { title: getPersonBySlug((await params).slug)?.person.name ?? "Not found" };
}

type Work = { item: Item; as: string | null };

export default async function PersonPage({ params }: Props) {
  const data = getPersonBySlug((await params).slug);
  if (!data) notFound();
  const { person: p, directed, acted, wrote, alongside } = data;
  const works = [...new Map([...directed, ...acted, ...wrote].map((w) => [w.item.id, w.item])).values()];
  const done = works.filter((i) => i.state !== "next");
  const mean = average(done.map((i) => i.rating));
  const best = [...done].sort(byRating)[0];
  const lines = getLines().filter((l) => l.saidBy === p.name || (wrote.length > 0 && l.source && wrote.some((w) => w.item.id === l.source!.id)));
  const roles = listText([directed.length && "Director", acted.length && "actor", wrote.length && "author"].filter((r): r is string => !!r));

  return (
    <article>
      <CoverLight src={best?.cover ?? works[0]?.cover} />
      <header className="flex flex-col gap-7 pt-8 sm:flex-row sm:items-center sm:gap-10 sm:pt-16">
        <Face name={p.name} photo={p.photo} size={176} className="max-sm:!w-32" />
        <div className="min-w-0">
          <h1 className="title-hero">{p.name}</h1>
          <p className="mt-4 max-w-[50ch] text-[1.0625rem] text-dim">
            {roles && roles[0].toUpperCase() + roles.slice(1)}.{" "}
            {done.length > 0 && <>{pluralize(done.length, "entry", "entries")} in the archive{mean !== null && <>, rated {mean.toFixed(1)} on average</>}.{" "}</>}
            {p.saved > 0 && <>{p.saved} more saved for later.</>}
          </p>
        </div>
      </header>

      {works.length === 0 && <p className="mt-14 text-dim">Nothing in the archive is linked to them at the moment.</p>}
      <Works title="Directed" works={directed} />
      <Works title="Appeared in" works={acted} />
      <Works title="Wrote" works={wrote} />

      {lines.length > 0 && <Section title="Lines"><Lines lines={lines} /></Section>}

      {alongside.length > 0 && (
        <Section title="Often alongside">
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2 xl:grid-cols-4">
            {alongside.map((a) => <li key={a.slug}><PersonRow name={a.name} slug={a.slug} photo={a.photo} detail={`${a.shared} in common`} /></li>)}
          </ul>
        </Section>
      )}
    </article>
  );
}

/** Newest first, with what is still to see kept apart so it is not mistaken for seen. */
function Works({ title, works }: { title: string; works: Work[] }) {
  const done = works.filter((w) => w.item.state !== "next");
  const later = works.filter((w) => w.item.state === "next");
  if (!works.length) return null;
  const wall = (list: Work[]) => (
    <ul className="wall">{list.map((w) => <li key={w.item.id}><Card item={w.item} detail={[w.as ? `as ${w.as}` : null, w.as ? null : w.item.year].filter(Boolean).join("") || undefined} /></li>)}</ul>
  );
  return (
    <Section title={title}>
      {done.length > 0 && wall(done)}
      {later.length > 0 && <><h3 className={`mb-4 text-dim ${done.length ? "mt-10" : ""}`}>Saved for later</h3>{wall(later)}</>}
    </Section>
  );
}
