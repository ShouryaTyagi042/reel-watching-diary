import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cover } from "@/components/Cover";
import { CoverLight } from "@/components/CoverLight";
import { Rating } from "@/components/Rating";
import { PageHeader, Section } from "@/components/Section";
import { VenueNameForm } from "@/components/VenueNameForm";
import { isAdmin } from "@/lib/auth";
import { average, coordText, formatDate, formatDateTime, mapUrl, pluralize } from "@/lib/format";
import { hrefOf } from "@/lib/kinds";
import { getVenueBySlug } from "@/lib/queries";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  // Never the label: for an unnamed cinema that is its position.
  return { title: getVenueBySlug((await params).slug)?.venue.name ?? "Cinema" };
}

export default async function CinemaPage({ params }: Props) {
  const data = getVenueBySlug((await params).slug);
  if (!data) notFound();
  const admin = await isAdmin();
  const { venue, shots } = data;
  const { visits } = venue;
  if (!venue.name && !admin) notFound();
  const mean = average(visits.map((v) => v.item.rating));
  const best = [...visits].sort((a, b) => (b.item.rating ?? 0) - (a.item.rating ?? 0))[0];

  return (
    <article>
      <CoverLight src={visits[0]?.item.cover} />
      <PageHeader title={venue.name ?? "Unnamed cinema"}>
        {pluralize(visits.length, "visit")}{visits.length > 1 && `, from ${formatDate(visits.at(-1)!.date)} to ${formatDate(visits[0].date)}`}.
        {mean !== null && <> You rate what you see here {mean.toFixed(1)} on average.</>}
        {best && visits.length > 2 && best.item.rating !== null && <> The best of it was {best.item.title}.</>}
      </PageHeader>

      {admin && (
        <div className="mt-6 space-y-3">
          <p className="meta">
            {coordText(venue.lat, venue.lng) ?? "Entered by hand. A photo with a location, added to a visit, will place it."}
            {venue.lat !== null && venue.lng !== null && <>, found from a photo. <a href={mapUrl(venue.lat, venue.lng)} target="_blank" rel="noreferrer" className="link">Open map</a></>}
          </p>
          <VenueNameForm id={venue.id} name={venue.name} />
          {venue.notes && <p className="meta max-w-2xl">{venue.notes}</p>}
        </div>
      )}

      <Section title="Every visit">
        {visits.length === 0 && <p className="text-dim">No entries are linked to this cinema yet.</p>}
        <ol className="max-w-3xl">
          {visits.map((v) => (
            <li key={v.key} className="border-t border-line first:border-t-0">
              <Link href={hrefOf(v.item)} className="group grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-x-5 py-3.5">
                <Cover title={v.item.title} src={v.item.cover} kind={v.item.kind} sizes="56px" />
                <span className="min-w-0">
                  <span className="block font-medium transition-colors group-hover:text-accent">{v.item.title}</span>
                  <span className="meta mt-0.5 block">{formatDate(v.date) ?? "Date not known"}{v.again && ", seen again"}</span>
                </span>
                <Rating value={v.item.rating} />
              </Link>
            </li>
          ))}
        </ol>
      </Section>

      {shots.length > 0 && (
        <Section title="Photos from here">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {shots.map((sh) => (
              <li key={sh.id}>
                <Link href={`/movies/${sh.movieSlug}`} className="group block">
                  <span className="well block aspect-[4/3]"><Image src={sh.path} alt={`Photo taken here during ${sh.movieTitle}`} fill sizes="(max-width: 640px) 45vw, 280px" className="object-cover" /></span>
                  <span className="mt-2 block truncate text-sm font-medium transition-colors group-hover:text-accent">{sh.movieTitle}</span>
                  <span className="meta">{admin ? formatDateTime(sh.capturedAt) : formatDate(sh.capturedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </article>
  );
}
