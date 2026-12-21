import Link from "next/link";
import { GameCover } from "./GameCover";
import { Stars } from "./Stars";
import type { Game } from "@/lib/queries";

export const hoursText = (h: number | null) =>
  h === null ? "hours not logged" : `${Number.isInteger(h) ? h : h.toFixed(1)} h`;

/** A grid of game covers, each with its year, hours and rating. */
export function GameGrid({ games }: { games: Game[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {games.map((g) => (
        <li key={g.id}>
          <Link href={`/games/${g.slug}`} className="group block">
            <GameCover title={g.title} path={g.coverPath} className="transition-opacity group-hover:opacity-90" />
            <span className="mt-3 block text-[13px] leading-snug text-text transition-colors group-hover:text-accent">
              {g.title}
            </span>
            <span className="mt-1.5 flex items-center justify-between gap-2">
              <span className="data text-[10px] text-faint">
                {[g.year, hoursText(g.hours)].filter(Boolean).join(" · ")}
              </span>
              <Stars value={g.ratingValue} raw={g.ratingRaw} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
