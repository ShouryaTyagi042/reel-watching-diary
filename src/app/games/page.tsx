import Link from "next/link";
import { GameGrid } from "@/components/GameGrid";
import { GenreChips } from "@/components/GenreLinks";
import { countGenres, getCompanies, getGames, type Game } from "@/lib/queries";
import { pluralize } from "@/lib/format";

export const metadata = { title: "Games" };

export default function GamesPage() {
  const games = getGames();
  const developers = getCompanies("developer");
  const publishers = getCompanies("publisher");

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

          <GenreChips base="/games" genres={countGenres(games)} />

          <Shelf title="Playing now" games={playing} />
          <Shelf title="Completed" games={completed} />
          <Shelf title="To play" games={toPlay} />
          <Shelf title="Played" note="No status recorded" games={other} />

          <Companies title="Developers" companies={developers} />
          <Companies title="Publishers" companies={publishers} />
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
      <GameGrid games={games} />
    </section>
  );
}

function Companies({ title, companies }: { title: string; companies: { name: string; slug: string; games: number }[] }) {
  if (companies.length === 0) return null;
  return (
    <section className="mt-14">
      <div className="mb-6 flex items-baseline gap-3 border-b border-line pb-3">
        <h2 className="display text-[26px]">{title}</h2>
        <span className="data text-[11px] text-faint">{companies.length}</span>
      </div>
      <ul className="flex flex-wrap gap-2">
        {companies.map((c) => (
          <li key={c.slug}>
            <Link
              href={`/games/companies/${c.slug}`}
              className="inline-flex items-baseline gap-2 border border-line px-3 py-1.5 text-[13px] text-dim transition-colors hover:border-accent hover:text-accent"
            >
              {c.name}
              <span className="data text-[10px] text-faint">{c.games}</span>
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
