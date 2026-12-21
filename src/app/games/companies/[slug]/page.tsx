import Link from "next/link";
import { notFound } from "next/navigation";
import { GameGrid } from "@/components/GameGrid";
import { getCompanyBySlug, type Game } from "@/lib/queries";
import { pluralize } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: getCompanyBySlug(slug)?.company.name ?? "Not found" };
}

export default async function CompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = getCompanyBySlug(slug);
  if (!data) notFound();
  const { company, developed, published } = data;

  // One game can sit in both lists (Rockstar made and released RDR2); count it once.
  const all = [...new Map([...developed, ...published].map((g) => [g.id, g])).values()];
  const hours = all.reduce((n, g) => n + (g.hours ?? 0), 0);
  const rated = all.filter((g) => g.ratingValue !== null);
  const avg = rated.length ? rated.reduce((n, g) => n + (g.ratingValue ?? 0), 0) / rated.length : null;
  const roles = [developed.length > 0 && "Developer", published.length > 0 && "Publisher"].filter(Boolean);

  return (
    <>
      <nav className="pt-8">
        <Link href="/games" className="label transition-colors hover:text-accent">
          ← Games
        </Link>
      </nav>

      <header className="pt-6">
        <p className="label">{roles.join(" & ")}</p>
        <h1 className="mt-2 display text-[clamp(2.25rem,6vw,3.75rem)] font-light leading-[0.98]">
          {company.name}
        </h1>
        <p className="data mt-4 text-[12px] text-faint">
          {[
            pluralize(all.length, "game"),
            hours > 0 && `${Math.round(hours).toLocaleString("en-GB")} hours played`,
            avg !== null && `averaging ${avg.toFixed(1)}/10`,
          ].filter(Boolean).join(" · ")}
        </p>
      </header>

      <Role title="Developed" games={developed} solo={!published.length} />
      <Role title="Published" games={published} solo={!developed.length} />
    </>
  );
}

/** A section of the company's games in one role. A heading only when there are two. */
function Role({ title, games, solo }: { title: string; games: Game[]; solo: boolean }) {
  if (games.length === 0) return null;
  return (
    <section className="mt-10">
      {!solo && (
        <div className="mb-6 flex items-baseline gap-3 border-b border-line pb-3">
          <h2 className="display text-[26px]">{title}</h2>
          <span className="data text-[11px] text-faint">{pluralize(games.length, "game")}</span>
        </div>
      )}
      <GameGrid games={games} />
    </section>
  );
}
