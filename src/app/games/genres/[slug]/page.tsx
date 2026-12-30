import Link from "next/link";
import { notFound } from "next/navigation";
import { GameGrid } from "@/components/GameGrid";
import { GenreChips } from "@/components/GenreLinks";
import { countGenres, getGames, getGamesInGenre } from "@/lib/queries";
import { pluralize } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const genre = getGamesInGenre(slug)?.genre.name;
  return { title: genre ? `${genre} games` : "Not found" };
}

export default async function GameGenrePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = getGamesInGenre(slug);
  if (!data) notFound();
  const { genre, items } = data;

  const hours = items.reduce((n, g) => n + (g.hours ?? 0), 0);
  const rated = items.filter((i) => i.ratingValue !== null);
  const avg = rated.length ? rated.reduce((n, i) => n + (i.ratingValue ?? 0), 0) / rated.length : null;

  return (
    <>
      <nav className="pt-8">
        <Link href="/games" className="label transition-colors hover:text-accent">
          ← Games
        </Link>
      </nav>

      <header className="pt-6">
        <h1 className="display text-[clamp(2.25rem,6vw,3.75rem)] font-light leading-[0.98]">{genre.name}</h1>
        <p className="data mt-4 text-[12px] text-faint">
          {[
            pluralize(items.length, "game"),
            hours > 0 && `${Math.round(hours).toLocaleString("en-GB")} hours played`,
            avg !== null && `averaging ${avg.toFixed(1)}/10`,
          ].filter(Boolean).join(" · ")}
        </p>
      </header>

      <GenreChips base="/games" genres={countGenres(getGames())} current={slug} />

      <section className="mt-10">
        <GameGrid games={items} />
      </section>
    </>
  );
}
