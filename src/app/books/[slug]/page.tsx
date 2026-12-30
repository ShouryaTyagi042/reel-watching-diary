import Link from "next/link";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { BookGrid } from "@/components/BookGrid";
import { BookNotes } from "@/components/BookNotes";
import { GenreLinks } from "@/components/GenreLinks";
import { Poster } from "@/components/Poster";
import { Stars } from "@/components/Stars";
import { genreRefs, getBookBySlug } from "@/lib/queries";
import { formatDate, ratingText } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: getBookBySlug(slug)?.book.title ?? "Not found" };
}

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = getBookBySlug(slug);
  if (!data) notFound();
  const { book, more } = data;

  return (
    <article className="pb-10">
      <nav className="pt-8">
        <Link href="/books" className="label transition-colors hover:text-accent">
          ← Books
        </Link>
      </nav>

      <header className="mt-6 grid gap-8 sm:grid-cols-[minmax(0,220px)_1fr] sm:gap-10 lg:grid-cols-[minmax(0,280px)_1fr]">
        <div className="w-[180px] sm:w-full">
          <Poster title={book.title} path={book.coverPath} priority sizes="(max-width: 640px) 180px, 280px" />
        </div>

        <div className="min-w-0">
          <h1 className="mt-2.5 display text-[clamp(2rem,6vw,3.75rem)] font-light leading-[0.98] tracking-[-0.02em] text-text">
            {book.title}
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Stars value={book.ratingValue} raw={book.ratingRaw} size="md" />
            {book.ratingValue !== null && (
              <span className="data text-[13px] text-text">{ratingText(book.ratingValue)}</span>
            )}
          </div>

          <dl className="mt-8 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label={book.authors.length > 1 ? "Authors" : "Author"}>
              {book.authors.length === 0 ? <Missing /> : book.authors.map((a, i) => (
                <Fragment key={a.slug}>
                  {i > 0 && ", "}
                  <Link href={`/books/authors/${a.slug}`} className="underline decoration-line-strong underline-offset-4 hover:text-accent">
                    {a.name}
                  </Link>
                </Fragment>
              ))}
            </Field>
            <Field label="First published">{book.year ?? <Missing />}</Field>
            <Field label="Status">{book.status ?? <Missing />}</Field>
            {book.genres && (
              <Field label="Genre"><GenreLinks base="/books" genres={genreRefs(book.genres)} /></Field>
            )}
            {book.finishedOn && <Field label="Finished">{formatDate(book.finishedOn)}</Field>}
            <Field label="Logged" hint="When this entry was added to the diary">
              {formatDate(book.createdTime) ?? <Missing />}
            </Field>
          </dl>

          {book.summary && (
            <p className="mt-8 max-w-2xl text-[15px] leading-relaxed text-dim">{book.summary}</p>
          )}
        </div>
      </header>

      {book.notes && (
        <section className="mt-16">
          <div className="mb-6 border-b border-line pb-3.5">
            <h2 className="display text-[26px]">Notes</h2>
          </div>
          <BookNotes text={book.notes} />
        </section>
      )}

      {more.length > 0 && (
        <section className="mt-16">
          <div className="mb-6 border-b border-line pb-3.5">
            <h2 className="display text-[26px]">More by {book.authors.map((a) => a.name).join(" and ")}</h2>
          </div>
          <BookGrid books={more} />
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
