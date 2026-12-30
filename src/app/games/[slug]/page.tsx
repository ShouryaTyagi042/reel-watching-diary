import Link from "next/link";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { GameCover } from "@/components/GameCover";
import { GenreLinks } from "@/components/GenreLinks";
import { Stars } from "@/components/Stars";
import { genreRefs, getGameBySlug, type CompanyRef } from "@/lib/queries";
import { formatDate, ratingText } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: getGameBySlug(slug)?.game.title ?? "Not found" };
}

export default async function GamePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = getGameBySlug(slug);
  if (!data) notFound();
  const { game, series, developers, publishers } = data;

  return (
    <article className="pb-10">
      <nav className="pt-8">
        <Link href="/games" className="label transition-colors hover:text-accent">
          ← Games
        </Link>
      </nav>

      <header className="mt-6 grid gap-8 sm:grid-cols-[minmax(0,220px)_1fr] sm:gap-10 lg:grid-cols-[minmax(0,280px)_1fr]">
        <div className="w-[180px] sm:w-full">
          <GameCover title={game.title} path={game.coverPath} priority sizes="(max-width: 640px) 180px, 280px" />
        </div>

        <div className="min-w-0">
          <h1 className="mt-2.5 display text-[clamp(2rem,6vw,3.75rem)] font-light leading-[0.98] tracking-[-0.02em] text-text">
            {game.title}
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Stars value={game.ratingValue} raw={game.ratingRaw} size="md" />
            {game.ratingValue !== null && (
              <span className="data text-[13px] text-text">{ratingText(game.ratingValue)}</span>
            )}
          </div>

          <dl className="mt-8 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Released">{game.year ?? <Missing />}</Field>
            <Field label={developers.length > 1 ? "Developers" : "Developer"}>
              <CompanyLinks companies={developers} />
            </Field>
            <Field label={publishers.length > 1 ? "Publishers" : "Publisher"}>
              <CompanyLinks companies={publishers} />
            </Field>
            <Field label="Status">{game.status ?? <Missing />}</Field>
            <Field label="Hours played">
              {game.hours !== null ? `${game.hours} h` : <Missing />}
            </Field>
            {game.genres && (
              <Field label="Genre"><GenreLinks base="/games" genres={genreRefs(game.genres)} /></Field>
            )}
            {game.series && <Field label="Series">{game.series}</Field>}
            {game.finishedOn && <Field label="Finished">{formatDate(game.finishedOn)}</Field>}
            <Field label="Logged" hint="When this entry was added to the diary">
              {formatDate(game.createdTime) ?? <Missing />}
            </Field>
          </dl>

          {game.summary && (
            <p className="mt-8 max-w-2xl text-[15px] leading-relaxed text-dim">{game.summary}</p>
          )}
        </div>
      </header>

      {series.length > 0 && (
        <section className="mt-16">
          <div className="mb-6 border-b border-line pb-3.5">
            <h2 className="display text-[26px]">More {game.series}</h2>
          </div>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {series.map((g) => (
              <li key={g.id}>
                <Link href={`/games/${g.slug}`} className="group block">
                  <GameCover title={g.title} path={g.coverPath} />
                  <span className="mt-3 block text-[13px] leading-snug text-text transition-colors group-hover:text-accent">
                    {g.title}
                  </span>
                  <span className="data mt-1 block text-[10px] text-faint">
                    {[g.year, g.hours !== null && `${g.hours} h`].filter(Boolean).join(" · ")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="label" title={hint}>{label}</dt>
      <dd className="mt-1.5 text-[14px] text-text">{children}</dd>
    </div>
  );
}

function CompanyLinks({ companies }: { companies: CompanyRef[] }) {
  if (companies.length === 0) return <Missing />;
  return companies.map((c, i) => (
    <Fragment key={c.slug}>
      {i > 0 && ", "}
      <Link href={`/games/companies/${c.slug}`} className="underline decoration-line-strong underline-offset-4 hover:text-accent">
        {c.name}
      </Link>
    </Fragment>
  ));
}

function Missing() {
  return <span className="text-faint italic">Not recorded</span>;
}
