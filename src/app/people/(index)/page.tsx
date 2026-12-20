import { Children } from "react";
import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { EmptyDiary } from "@/components/EmptyDiary";
import { getPeople, isEmpty, type PersonSummary } from "@/lib/queries";
import { pluralize } from "@/lib/format";

export const metadata = { title: "People" };

export default function PeoplePage() {
  if (isEmpty()) return <EmptyDiary />;

  // Credits count only films marked Watched; anyone with none is left out.
  const people = getPeople({ watchedOnly: true }).filter((p) => p.actedIn + p.directed > 0);
  const byName = (a: PersonSummary, b: PersonSummary) => a.name.localeCompare(b.name);
  const directors = people.filter((p) => p.directed > 0);
  const withPhoto = people.filter((p) => p.photoPath).length;
  const topDirectors = directors.filter((p) => p.directed >= 2);
  const otherDirectors = directors.filter((p) => p.directed < 2).sort(byName);
  const actors = people.filter((p) => p.directed === 0);
  const topActors = actors.filter((p) => p.actedIn >= 3);
  const otherActors = actors.filter((p) => p.actedIn < 3).sort(byName);

  return (
    <>
      <header className="pt-10 sm:pt-14">
        <h1 className="mt-2 display text-[clamp(2rem,5vw,3.25rem)]">
          People
        </h1>
        <p className="mt-5 max-w-2xl text-[14px] leading-relaxed text-dim">
          Everyone credited on a film you've watched. Headshots are matched to people by name from your
          assets folder, anyone without one is drawn with their initials rather than a stand-in face.
        </p>
      </header>

      <dl className="mt-9 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
        <Stat label="Credited" value={people.length} />
        <Stat label="Directors" value={directors.length} />
        <Stat label="Actors in 3+ films" value={topActors.length} />
        <Stat label="With a headshot" value={withPhoto} />
      </dl>

      {directors.length > 0 && (
        <Group
          title="Directors"
          label={`${pluralize(directors.length, "director")}, ${topDirectors.length} with 2+ films`}
          more={otherDirectors}
        >
          {topDirectors.map((p) => <PersonTile key={p.slug} person={p} />)}
        </Group>
      )}

      {actors.length > 0 && (
        <Group
          title="Actors"
          label={`${pluralize(actors.length, "actor")}, ${topActors.length} with 3+ films`}
          more={otherActors}
        >
          {topActors.map((p) => <PersonTile key={p.slug} person={p} />)}
        </Group>
      )}
    </>
  );
}

function PersonTile({ person }: { person: PersonSummary }) {
  const credits =
    person.directed > 0 && person.actedIn > 0
      ? `${person.directed} directed, ${person.actedIn} acted`
      : person.directed > 0
        ? pluralize(person.directed, "film")
        : person.actedIn > 0
          ? pluralize(person.actedIn, "film")
          : "no film linked";

  return (
    <li>
      <Link href={`/people/${person.slug}`} className="group block text-center">
        <Avatar name={person.name} photoPath={person.photoPath} size={112} className="mx-auto w-full" />
        <span className="mt-3 block text-[13px] leading-snug text-text transition-colors group-hover:text-accent">
          {person.name}
        </span>
        <span className="data mt-1 block text-[10px] text-faint">{credits}</span>
      </Link>
    </li>
  );
}

const GRID = "grid grid-cols-3 gap-x-4 gap-y-8 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8";

function Group({
  title,
  label,
  more = [],
  children,
}: {
  title: string;
  label: string;
  /** People hidden behind "Show more". */
  more?: PersonSummary[];
  children: React.ReactNode;
}) {
  const hasTop = Children.count(children) > 0;
  return (
    <details open className="group mt-14">
      <summary className="mb-6 flex cursor-pointer list-none items-baseline gap-3 border-b border-line pb-3 [&::-webkit-details-marker]:hidden">
        <h2 className="display text-[26px] transition-colors group-hover:text-accent">{title}</h2>
        <span className="data text-[11px] text-faint">{label}</span>
        <span
          aria-hidden
          className="ml-auto self-center text-[12px] text-faint transition-transform duration-200 group-open:rotate-90"
        >
          ▶
        </span>
      </summary>
      {hasTop && <ul className={GRID}>{children}</ul>}
      {more.length > 0 && (
        <details className={`group/more ${hasTop ? "mt-8" : ""}`}>
          <summary className="data inline-flex cursor-pointer list-none items-center gap-2 border border-line px-3 py-1.5 text-[11px] text-dim transition-colors hover:text-accent [&::-webkit-details-marker]:hidden">
            <span className="group-open/more:hidden">Show {more.length} more</span>
            <span className="hidden group-open/more:inline">Show less</span>
          </summary>
          <ul className={`${GRID} mt-8`}>
            {more.map((p) => <PersonTile key={p.slug} person={p} />)}
          </ul>
        </details>
      )}
    </details>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-bg px-4 py-5">
      <dd className="display text-[30px] leading-none text-text">{value}</dd>
      <dt className="label mt-2.5">{label}</dt>
    </div>
  );
}
