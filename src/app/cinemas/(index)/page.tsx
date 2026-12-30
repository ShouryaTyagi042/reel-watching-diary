import Link from "next/link";
import { Rail } from "@/components/Card";
import { EmptyArchive, Empty, PageHeader, Section } from "@/components/Section";
import { isAdmin } from "@/lib/auth";
import { average, formatDate, pluralize } from "@/lib/format";
import { getVisits } from "@/lib/items";
import { getVenues, isEmpty, type VenueSummary } from "@/lib/queries";

export const metadata = { title: "Cinemas" };

export default async function CinemasPage() {
  if (isEmpty()) return <EmptyArchive />;
  const admin = await isAdmin();
  const venues = getVenues();
  // An unnamed cinema's address spells out where it is, so only the owner is told of it.
  const shown = venues.filter((v) => admin || v.name);
  const visits = getVisits();
  const unplaced = visits.filter((v) => !v.venueId || (!admin && !venues.find((x) => x.id === v.venueId)?.name));
  const latest = visits[0];

  return (
    <>
      <PageHeader title="Cinemas">
        {pluralize(visits.length, "visit")} to the cinema{latest && <>, most recently on {formatDate(latest.date)} for <Link href={`/movies/${latest.item.slug}`} className="link text-text">{latest.item.title}</Link></>}.
      </PageHeader>
      {visits.length === 0 && <Empty title="No visits yet">Mark a film as seen in a cinema and it is counted here.</Empty>}
      {shown.map((v) => <Venue key={v.id} v={v} admin={admin} />)}
      {unplaced.length > 0 && (
        <Section title="Somewhere else" note={`${pluralize(unplaced.length, "visit")} where the cinema was not recorded`} className="mt-16">
          <Rail items={[...new Map(unplaced.map((v) => [v.item.id, v.item])).values()]} />
        </Section>
      )}
    </>
  );
}

function Venue({ v, admin }: { v: VenueSummary; admin: boolean }) {
  const mean = average(v.visits.map((x) => x.item.rating));
  const placed = v.lat !== null;
  const first = v.visits.at(-1)?.date;
  const last = v.visits[0]?.date;
  return (
    <section className="mt-14 grid gap-x-12 gap-y-5 border-t border-line pt-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <div>
        <h2 className="display text-[1.75rem]"><Link href={`/cinemas/${v.slug}`} className="transition-colors hover:text-accent">{v.name ?? "Unnamed cinema"}</Link></h2>
        <p className="mt-2 text-dim">
          {pluralize(v.visits.length, "visit")}{first && (first === last ? `, on ${formatDate(first)}` : `, ${formatDate(first)} to ${formatDate(last)}`)}
        </p>
        {mean !== null && <p className="mt-0.5 text-dim">{mean.toFixed(1)} average rating</p>}
        {admin && <p className="label mt-3">{placed ? "Found from the location on a photo" : "Entered by hand, no location"}</p>}
      </div>
      <div className="min-w-0"><Rail items={[...new Map(v.visits.map((x) => [x.item.id, x.item])).values()]} /></div>
    </section>
  );
}
