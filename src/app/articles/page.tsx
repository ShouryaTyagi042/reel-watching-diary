import Link from "next/link";
import { ArticleList } from "@/components/ArticleList";
import { GenreChips } from "@/components/GenreLinks";
import { countGenres, getArticles, type Article } from "@/lib/queries";
import { pluralize } from "@/lib/format";

export const metadata = { title: "Articles" };

export default function ArticlesPage() {
  const articles = getArticles();
  // Authors are stored the way genres are, so the same count works for both.
  const authors = countGenres(articles.map((a) => ({ genres: a.authors })));

  const reading = articles.filter((a) => a.status === "Reading");
  const finished = articles.filter((a) => a.status === "Finished");
  const toRead = articles.filter((a) => a.status === "To Read");
  const other = articles.filter((a) => !a.status || !["Reading", "Finished", "To Read"].includes(a.status));

  const rated = articles.filter((a) => a.ratingValue !== null);
  const avg = rated.length ? rated.reduce((n, a) => n + (a.ratingValue ?? 0), 0) / rated.length : null;

  return (
    <>
      <header className="pt-10 sm:pt-14">
        <h1 className="display text-[clamp(2.5rem,6vw,4rem)]">Articles</h1>
        <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-dim">
          Pieces worth keeping from around the web. A title opens the article itself.
        </p>
      </header>

      {articles.length === 0 ? (
        <div className="py-24 text-center">
          <h2 className="display text-2xl">No articles yet</h2>
          <p className="mt-3 text-sm text-dim">Run <span className="data">npm run import</span> to seed them.</p>
        </div>
      ) : (
        <>
          <dl className="mt-9 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
            <Stat label="Finished" value={String(finished.length)} />
            <Stat label="Reading" value={String(reading.length)} />
            <Stat label="Authors" value={String(authors.length)} />
            <Stat label="Average rating" value={avg === null ? "—" : `${avg.toFixed(1)}/10`} />
          </dl>

          <GenreChips base="/articles" genres={countGenres(articles)} />

          <Shelf title="Reading now" articles={reading} />
          <Shelf title="Finished" articles={finished} />
          <Shelf title="To read" articles={toRead} />
          <Shelf title="Other" note="No status recorded" articles={other} />

          {authors.length > 0 && (
            <section className="mt-14">
              <div className="mb-6 flex items-baseline gap-3 border-b border-line pb-3">
                <h2 className="display text-[26px]">Authors</h2>
                <span className="data text-[11px] text-faint">{authors.length}</span>
              </div>
              <ul className="flex flex-wrap gap-2">
                {authors.map((a) => (
                  <li key={a.slug}>
                    <Link
                      href={`/articles/authors/${a.slug}`}
                      className="inline-flex items-baseline gap-2 border border-line px-3 py-1.5 text-[13px] text-dim transition-colors hover:border-accent hover:text-accent"
                    >
                      {a.name}
                      <span className="data text-[10px] text-faint">{a.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </>
  );
}

function Shelf({ title, note, articles }: { title: string; note?: string; articles: Article[] }) {
  if (articles.length === 0) return null;
  return (
    <section className="mt-14">
      <div className="mb-6 flex items-baseline gap-3">
        <h2 className="display text-[26px]">{title}</h2>
        <span className="data text-[11px] text-faint">
          {note ? `${note}, ` : ""}{pluralize(articles.length, "article")}
        </span>
      </div>
      <ArticleList articles={articles} />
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
