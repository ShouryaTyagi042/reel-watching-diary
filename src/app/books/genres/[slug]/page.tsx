import Link from "next/link";
import { notFound } from "next/navigation";
import { BookGrid } from "@/components/BookGrid";
import { GenreChips } from "@/components/GenreLinks";
import { countGenres, getBooks, getBooksInGenre } from "@/lib/queries";
import { pluralize } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const genre = getBooksInGenre(slug)?.genre.name;
  return { title: genre ? `${genre} books` : "Not found" };
}

export default async function BookGenrePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = getBooksInGenre(slug);
  if (!data) notFound();
  const { genre, items } = data;

  const rated = items.filter((i) => i.ratingValue !== null);
  const avg = rated.length ? rated.reduce((n, i) => n + (i.ratingValue ?? 0), 0) / rated.length : null;

  return (
    <>
      <nav className="pt-8">
        <Link href="/books" className="label transition-colors hover:text-accent">
          ← Books
        </Link>
      </nav>

      <header className="pt-6">
        <h1 className="display text-[clamp(2.25rem,6vw,3.75rem)] font-light leading-[0.98]">{genre.name}</h1>
        <p className="data mt-4 text-[12px] text-faint">
          {[
            pluralize(items.length, "book"),
            avg !== null && `averaging ${avg.toFixed(1)}/10`,
          ].filter(Boolean).join(" · ")}
        </p>
      </header>

      <GenreChips base="/books" genres={countGenres(getBooks())} current={slug} />

      <section className="mt-10">
        <BookGrid books={items} />
      </section>
    </>
  );
}
