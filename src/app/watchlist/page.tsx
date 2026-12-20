import Link from "next/link";
import { PosterGallery } from "@/components/PosterGallery";
import { PosterFlight } from "@/components/PosterFlight";
import { getWatchlist, type MovieCard } from "@/lib/queries";

export const metadata = { title: "Watchlist" };

export default function WatchlistPage() {
  const list = getWatchlist();

  // Series with more than one film are shelved together; the rest are singles.
  const bySeries = new Map<string, MovieCard[]>();
  const singles: MovieCard[] = [];
  for (const m of list) {
    const key = m.seriesName?.trim();
    if (!key) { singles.push(m); continue; }
    bySeries.set(key, [...(bySeries.get(key) ?? []), m]);
  }
  const series = [...bySeries.entries()].filter(([, ms]) => ms.length > 1);
  for (const [name, ms] of bySeries) if (ms.length === 1) singles.push(...ms);
  singles.sort((a, b) => a.title.localeCompare(b.title));

  return (
    <>
      <header data-fade className="pt-12 sm:pt-20">
        <h1 className="display text-[clamp(2.5rem,6vw,4rem)]">Watchlist</h1>
        <p className="mt-3 text-[14px] text-faint">
          {list.length} still to watch. They join the diary once watched.
        </p>
      </header>

      {list.length === 0 ? (
        <div className="py-24 text-center">
          <h2 className="display text-2xl">Nothing on the list</h2>
          <p className="mt-3 text-sm text-dim">
            Entries with the status “To Watch” appear here.
          </p>
          <Link href="/library" className="mt-7 inline-block border border-line px-4 py-2.5 text-[13px] text-dim hover:border-accent hover:text-accent">
            Browse the library
          </Link>
        </div>
      ) : (
        <PosterFlight>
          {series.map(([name, ms]) => (
            <section key={name} className="mt-14">
              <h2 className="display border-b border-line pb-3 text-[22px] sm:text-[26px]">
                {name} <span className="data text-[12px] text-faint">{ms.length} films</span>
              </h2>
              <div className="mt-6"><PosterGallery movies={ms} view="grid" /></div>
            </section>
          ))}
          {singles.length > 0 && (
            <section className="mt-14">
              {series.length > 0 && (
                <h2 className="display border-b border-line pb-3 text-[22px] sm:text-[26px]">Standalone</h2>
              )}
              <div className="mt-6"><PosterGallery movies={singles} view="grid" /></div>
            </section>
          )}
        </PosterFlight>
      )}
    </>
  );
}
