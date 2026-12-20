import Link from "next/link";
import { GameCover } from "@/components/GameCover";
import { Stars } from "@/components/Stars";
import { getGames, type Game } from "@/lib/queries";
import { pluralize } from "@/lib/format";

export const metadata = { title: "Games" };

const hoursText = (h: number | null) =>
  h === null ? "hours not logged" : `${Number.isInteger(h) ? h : h.toFixed(1)} h`;

export default function GamesPage() {
  const games = getGames();

  const playing = games.filter((g) => g.status === "Playing");
  const completed = games.filter((g) => g.status === "Completed");
  const toPlay = games.filter((g) => g.status === "To Play");
  const other = games.filter((g) => !g.status || !["Playing", "Completed", "To Play"].includes(g.status));

  const hours = games.reduce((n, g) => n + (g.hours ?? 0), 0);
  const rated = games.filter((g) => g.ratingValue !== null);
  const avg = rated.length ? rated.reduce((n, g) => n + (g.ratingValue ?? 0), 0) / rated.length : null;

  return (
    <>
      <header className="pt-10 sm:pt-14">
        <h1 className="display text-[clamp(2.5rem,6vw,4rem)]">Games</h1>
        <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-dim">
          Video games played, with the hours they took. Covers are the box art from each game’s
          Wikipedia article unless you have put your own in <span className="data">src/Game Covers</span>.
        </p>
      </header>

      {games.length === 0 ? (
        <div className="py-24 text-center">
          <h2 className="display text-2xl">No games yet</h2>
          <p className="mt-3 text-sm text-dim">Run <span className="data">npm run import</span> to seed them.</p>
        </div>
      ) : (
        <>
          <dl className="mt-9 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
            <Stat label="Played" value={String(games.length)} />
            <Stat label="Hours" value={Math.round(hours).toLocaleString("en-GB")} />
            <Stat label="Completed" value={String(completed.length)} />
            <Stat label="Average rating" value={avg === null ? "—" : `${avg.toFixed(1)}/10`} />
          </dl>

          <Shelf title="Playing now" games={playing} />
          <Shelf title="Completed" games={completed} />
          <Shelf title="To play" games={toPlay} />
          <Shelf title="Played" note="No status recorded" games={other} />
        </>
      )}
    </>
  );
}

function Shelf({ title, note, games }: { title: string; note?: string; games: Game[] }) {
  if (games.length === 0) return null;
  return (
    <section className="mt-14">
      <div className="mb-6 flex items-baseline gap-3 border-b border-line pb-3">
        <h2 className="display text-[26px]">{title}</h2>
        <span className="data text-[11px] text-faint">
          {note ? `${note}, ` : ""}{pluralize(games.length, "game")}
        </span>
      </div>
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
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-bg px-4 py-5">
      <dd className="display text-[30px] leading-none text-text">{value}</dd>
      <dt className="label mt-2.5">{label}</dt>
    </div>
  );
}
