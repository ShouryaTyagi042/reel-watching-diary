import Link from "next/link";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { ArticleList } from "@/components/ArticleList";
import { BookNotes } from "@/components/BookNotes";
import { GenreLinks } from "@/components/GenreLinks";
import { Stars } from "@/components/Stars";
import { genreRefs, getArticleBySlug } from "@/lib/queries";
import { formatDate, ratingText } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: getArticleBySlug(slug)?.article.title ?? "Not found" };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = getArticleBySlug(slug);
  if (!data) notFound();
  const { article, more } = data;
  const authors = genreRefs(article.authors);

  return (
    <article className="pb-10">
      <nav className="pt-8">
        <Link href="/articles" className="label transition-colors hover:text-accent">
          ← Articles
        </Link>
      </nav>

      <header className="mt-6">
        <h1 className="display max-w-4xl text-[clamp(2rem,5vw,3.25rem)] font-light leading-[1.02] tracking-[-0.02em] text-text">
          {article.title}
        </h1>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Stars value={article.ratingValue} raw={article.ratingRaw} size="md" />
          {article.ratingValue !== null && (
            <span className="data text-[13px] text-text">{ratingText(article.ratingValue)}</span>
          )}
        </div>

        {article.url && (
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-7 inline-flex items-center gap-2 bg-accent px-5 py-3 text-[14px] font-medium text-on-accent transition-transform active:scale-[0.98]"
          >
            Read the article
            <ArrowUpRight size={15} weight="bold" aria-hidden />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}

        <dl className="mt-8 grid max-w-4xl gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={authors.length > 1 ? "Authors" : "Author"}>
            {authors.length === 0 ? <Missing /> : authors.map((a, i) => (
              <Fragment key={a.slug}>
                {i > 0 && ", "}
                <Link href={`/articles/authors/${a.slug}`} className="underline decoration-line-strong underline-offset-4 hover:text-accent">
                  {a.name}
                </Link>
              </Fragment>
            ))}
          </Field>
          {article.site && <Field label="Published in">{article.site}</Field>}
          <Field label="Published">{formatDate(article.publishedOn) ?? <Missing />}</Field>
          <Field label="Status">{article.status ?? <Missing />}</Field>
          {article.genres && (
            <Field label="Category"><GenreLinks base="/articles" genres={genreRefs(article.genres)} /></Field>
          )}
          <Field label="Logged" hint="When this entry was added to the diary">
            {formatDate(article.createdTime) ?? <Missing />}
          </Field>
        </dl>

        {article.summary && (
          <p className="mt-8 max-w-2xl text-[15px] leading-relaxed text-dim">{article.summary}</p>
        )}
      </header>

      {article.notes && (
        <section className="mt-16">
          <div className="mb-6 border-b border-line pb-3.5">
            <h2 className="display text-[26px]">Notes</h2>
          </div>
          <BookNotes text={article.notes} />
        </section>
      )}

      {more.length > 0 && (
        <section className="mt-16">
          <h2 className="display mb-6 text-[26px]">More by {authors.map((a) => a.name).join(" and ")}</h2>
          <ArticleList articles={more} />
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

function Missing() {
  return <span className="text-faint italic">Not recorded</span>;
}
