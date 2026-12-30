import Link from "next/link";
import { Fragment } from "react";
import type { GenreRef } from "@/lib/queries";

/** The genres of one game, book or article as inline links. `base` is its section, e.g. "/games". */
export function GenreLinks({ base, genres }: { base: string; genres: GenreRef[] }) {
  return genres.map((g, i) => (
    <Fragment key={g.slug}>
      {i > 0 && ", "}
      <Link href={`${base}/genres/${g.slug}`} className="underline decoration-line-strong underline-offset-4 hover:text-accent">
        {g.name}
      </Link>
    </Fragment>
  ));
}

/** Every genre on a shelf as a row of chips, with the open one marked. */
export function GenreChips({ base, genres, current }: {
  base: string;
  genres: (GenreRef & { count: number })[];
  current?: string;
}) {
  if (genres.length === 0) return null;
  const chip = (on: boolean) =>
    `inline-flex items-baseline gap-2 border px-3 py-1.5 text-[13px] transition-colors hover:border-accent hover:text-accent ${
      on ? "border-accent text-accent" : "border-line text-dim"
    }`;
  return (
    <nav aria-label="Categories" className="mt-8">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link href={base} aria-current={current ? undefined : "page"} className={chip(!current)}>All</Link>
        </li>
        {genres.map((g) => (
          <li key={g.slug}>
            <Link
              href={`${base}/genres/${g.slug}`}
              aria-current={g.slug === current ? "page" : undefined}
              className={chip(g.slug === current)}
            >
              {g.name}
              <span className="data text-[10px] text-faint">{g.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
