import Link from "next/link";
import { notFound } from "next/navigation";
import { BookGrid } from "@/components/BookGrid";
import { getAuthorBySlug } from "@/lib/queries";
import { pluralize } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: getAuthorBySlug(slug)?.author.name ?? "Not found" };
}

export default async function AuthorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = getAuthorBySlug(slug);
  if (!data) notFound();
  const { author, books } = data;

  const rated = books.filter((b) => b.ratingValue !== null);
  const avg = rated.length ? rated.reduce((n, b) => n + (b.ratingValue ?? 0), 0) / rated.length : null;

  return (
    <>
      <nav className="pt-8">
        <Link href="/books" className="label transition-colors hover:text-accent">
          ← Books
        </Link>
      </nav>

      <header className="pt-6">
        <p className="label">Author</p>
        <h1 className="mt-2 display text-[clamp(2.25rem,6vw,3.75rem)] font-light leading-[0.98]">{author.name}</h1>
        <p className="data mt-4 text-[12px] text-faint">
          {[pluralize(books.length, "book"), avg !== null && `averaging ${avg.toFixed(1)}/10`].filter(Boolean).join(" · ")}
        </p>
      </header>

      <section className="mt-10">
        <BookGrid books={books} />
      </section>
    </>
  );
}
