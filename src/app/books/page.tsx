import Link from "next/link";
import { BookGrid } from "@/components/BookGrid";
import { GenreChips } from "@/components/GenreLinks";
import { countGenres, getAuthors, getBooks, type Book } from "@/lib/queries";
import { pluralize } from "@/lib/format";

export const metadata = { title: "Books" };

export default function BooksPage() {
  const books = getBooks();
  const authors = getAuthors();

  const reading = books.filter((b) => b.status === "Reading");
  const finished = books.filter((b) => b.status === "Finished");
  const toRead = books.filter((b) => b.status === "To Read");
  const other = books.filter((b) => !b.status || !["Reading", "Finished", "To Read"].includes(b.status));

  const rated = books.filter((b) => b.ratingValue !== null);
  const avg = rated.length ? rated.reduce((n, b) => n + (b.ratingValue ?? 0), 0) / rated.length : null;

  return (
    <>
      <header className="pt-10 sm:pt-14">
        <h1 className="display text-[clamp(2.5rem,6vw,4rem)]">Books</h1>
        <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-dim">
          Books read, being read and waiting their turn. To use your own cover, put it
          in <span className="data">src/Book Covers</span>.
        </p>
      </header>

      {books.length === 0 ? (
        <div className="py-24 text-center">
          <h2 className="display text-2xl">No books yet</h2>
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

          <GenreChips base="/books" genres={countGenres(books)} />

          <Shelf title="Reading now" books={reading} />
          <Shelf title="Finished" books={finished} />
          <Shelf title="To read" books={toRead} />
          <Shelf title="Other" note="No status recorded" books={other} />

          <section className="mt-14">
            <div className="mb-6 flex items-baseline gap-3 border-b border-line pb-3">
              <h2 className="display text-[26px]">Authors</h2>
              <span className="data text-[11px] text-faint">{authors.length}</span>
            </div>
            <ul className="flex flex-wrap gap-2">
              {authors.map((a) => (
                <li key={a.slug}>
                  <Link
                    href={`/books/authors/${a.slug}`}
                    className="inline-flex items-baseline gap-2 border border-line px-3 py-1.5 text-[13px] text-dim transition-colors hover:border-accent hover:text-accent"
                  >
                    {a.name}
                    <span className="data text-[10px] text-faint">{a.books}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </>
  );
}

function Shelf({ title, note, books }: { title: string; note?: string; books: Book[] }) {
  if (books.length === 0) return null;
  return (
    <section className="mt-14">
      <div className="mb-6 flex items-baseline gap-3 border-b border-line pb-3">
        <h2 className="display text-[26px]">{title}</h2>
        <span className="data text-[11px] text-faint">
          {note ? `${note}, ` : ""}{pluralize(books.length, "book")}
        </span>
      </div>
      <BookGrid books={books} />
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
