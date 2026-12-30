import Link from "next/link";
import { notFound } from "next/navigation";
import { CinemaPicker } from "@/components/CinemaPicker";
import { DetailBody, DetailHero, Names, Related, SeriesRow } from "@/components/Detail";
import { PersonRow } from "@/components/Face";
import { AddLine, Lines } from "@/components/Lines";
import { Notes } from "@/components/Notes";
import { RemoveViewing } from "@/components/RemoveViewing";
import { Section } from "@/components/Section";
import { ShotUpload } from "@/components/ShotUpload";
import { isAdmin } from "@/lib/auth";
import { formatDate, formatDateTime, formatLongDay, mapUrl, pluralize, coordText } from "@/lib/format";
import { getKnownVenues, getMovieBySlug, getRelated } from "@/lib/queries";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  return { title: getMovieBySlug((await params).slug)?.movie.title ?? "Not found" };
}

/** Beyond this the cast folds away; the billing order puts the leads first. */
const CAST = 9;

export default async function MoviePage({ params }: Props) {
  const data = getMovieBySlug((await params).slug);
  if (!data) notFound();
  // Hiding a control is courtesy, not security. The gate is on the route.
  const admin = await isAdmin();
  const { item, movie, cast, directors, shots, visit, rewatches, lines, series } = data;
  const seen = item.state === "done";
  const related = getRelated(item, 8);

  const place = visit?.venueSlug && (visit.venueName || admin)
    ? <Link href={`/cinemas/${visit.venueSlug}`} className="link text-text">{visit.venueName ?? "an unnamed cinema"}</Link>
    : movie.watchedInTheatre ? "a cinema" : null;
  const when =
    item.state === "next" ? `On the watchlist since ${formatDate(movie.createdTime)}`
    : item.state === "now" ? `Since ${formatDate(item.date)}`
    : <>{item.dated ? formatLongDay(item.date) + ` ${item.date!.slice(0, 4)}` : `Logged ${formatDate(movie.createdTime)}`}{place && <>, at {place}</>}{rewatches.length > 0 && `, and ${pluralize(rewatches.length, "time")} since`}</>;

  const Cast = ({ list }: { list: typeof cast }) => (
    <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2 xl:grid-cols-3">
      {list.map((p) => <li key={p.slug}><PersonRow name={p.name} slug={p.slug} photo={p.photoPath} detail={p.role} size={56} /></li>)}
    </ul>
  );

  return (
    <article>
      <DetailHero item={item} admin={admin} when={when} byline={
        <>{[movie.year, item.kind === "show" ? "show" : null].filter(Boolean).join(" ")}{directors.length > 0 && <>{movie.year ? ", directed by " : "Directed by "}<Names list={directors} /></>}</>
      } />

      <DetailBody facts={[
          ["Series", movie.seriesName && <Link href={`/library?q=${encodeURIComponent(movie.seriesName)}`} className="link">{movie.seriesName}</Link>],
          ["Seen in", place && <span className="inline-block first-letter:uppercase">{place}</span>],
          ["Added to the archive", item.dated && formatDate(movie.createdTime)],
          ["Last changed", movie.updatedAt && formatDate(movie.updatedAt)],
        ]}>
        {movie.notes && <Section title="Notes" className=""><Notes text={movie.notes} /></Section>}

        {(lines.length > 0 || (admin && item.state !== "next")) && (
          <Section title="Lines" className="">
            {lines.length > 0 && <div className="mb-6"><Lines lines={lines} /></div>}
            <AddLine source={{ kind: item.kind, slug: item.slug }} />
          </Section>
        )}

        {seen && (movie.watchedInTheatre || rewatches.length > 0) && (
          <Section title={rewatches.length ? "Every viewing" : "The cinema visit"} className="">
            <ol className="space-y-5">
              <li>
                <p className="font-medium">{(admin && visit?.visitedAtSource === "photo-exif" ? formatDateTime(visit.visitedAt) : formatDate(item.date)) ?? "Date not known"}</p>
                <p className="meta mt-0.5">
                  {movie.watchedInTheatre ? <>In a cinema{place && place !== "a cinema" && <>, {place}</>}. </> : "The first time. "}
                  {movie.watchedInTheatre && (visit?.visitedAtSource === "photo-exif" ? "The time comes from a photo taken that night." : !item.dated && "The day is when it was logged.")}
                  {movie.watchedInTheatre && !visit?.venueSlug && " Which one was not recorded."}
                </p>
                {admin && visit?.lat != null && visit?.lng != null && (
                  <p className="meta mt-1">{coordText(visit.lat, visit.lng)}, <a href={mapUrl(visit.lat, visit.lng)} target="_blank" rel="noreferrer" className="link">open map</a></p>
                )}
                {admin && movie.watchedInTheatre && (
                  <div className="mt-3">
                    <CinemaPicker slug={movie.slug} current={{ id: visit?.venueId ?? null, name: visit?.venueName ?? null, label: visit?.venueLabel ?? null }} venues={getKnownVenues()} />
                  </div>
                )}
              </li>
              {rewatches.map((r) => (
                <li key={r.id} className="border-t border-line pt-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-medium">{formatDate(r.watchedOn)}</p>
                      <p className="meta mt-0.5">Watched again{r.inCinema && <>, in {r.venueName ? <Link href={`/cinemas/${r.venueSlug}`} className="link">{r.venueName}</Link> : "a cinema"}</>}</p>
                    </div>
                    {admin && <RemoveViewing slug={movie.slug} id={r.id} day={formatDate(r.watchedOn)!} />}
                  </div>
                  {r.note && <p className="words mt-2 max-w-[60ch] text-[1.0625rem] text-dim">{r.note}</p>}
                </li>
              ))}
            </ol>
          </Section>
        )}

        {(shots.length > 0 || (admin && movie.watchedInTheatre)) && (
          <Section title="Photos from the night" className="">
            {/* Each photo carries the GPS and the exact minute it was taken, plus the
                camera's filename. Those are the owner's, and are withheld here rather
                than in ShotUpload so they stay out of the serialised props too. */}
            <ShotUpload slug={movie.slug} title={movie.title} admin={admin} watchedInTheatre={movie.watchedInTheatre}
              shots={shots.map((sh) => ({
                id: sh.id, path: sh.path, capturedAt: admin ? sh.capturedAt : sh.capturedAt?.slice(0, 10) ?? null,
                placed: admin && sh.lat !== null, sourceName: admin ? sh.sourceName : null,
              }))} />
          </Section>
        )}

        {cast.length > 0 && (
          <Section title="Cast" className="">
            <Cast list={cast.slice(0, CAST)} />
            {cast.length > CAST && (
              <details className="group/cast mt-2">
                <summary className="btn btn-plain list-none px-3 group-open/cast:hidden [&::-webkit-details-marker]:hidden">Show all {cast.length}</summary>
                <Cast list={cast.slice(CAST)} />
              </details>
            )}
          </Section>
        )}
      </DetailBody>

      <SeriesRow item={item} series={series} title={movie.seriesName ?? ""} />
      <Related items={related} />

      {admin && <Record rows={[
        ["Record id", movie.id],
        ["Came from", movie.sourcePath ?? "Created here"],
        ["Original artwork reference", movie.coverRaw],
        ["Artwork matched by", movie.posterMatch
          ? { "content-hash": "identical bytes in your thumbnails folder", "export-cover": "the artwork shipped alongside the record", slug: "filename match", uploaded: "uploaded here" }[movie.posterMatch] ?? movie.posterMatch
          : "no local artwork"],
        ["Rating as stored", movie.ratingRaw],
        ["Title as stored", movie.titleRaw],
      ]} />}
    </article>
  );
}

/** Where the record came from, for when something looks wrong. */
function Record({ rows }: { rows: [string, string | null][] }) {
  return (
    <details className="mt-20">
      <summary className="label w-fit hover:text-text">Record details</summary>
      <dl className="mt-4 grid max-w-3xl gap-x-10 gap-y-3 sm:grid-cols-2">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k}><dt className="label">{k}</dt><dd className="break-all font-mono text-[0.8125rem] text-dim">{v}</dd></div>
        ))}
      </dl>
    </details>
  );
}
