import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleList } from "@/components/ArticleList";
import { GenreChips } from "@/components/GenreLinks";
import { countGenres, getArticles, getArticlesInGenre } from "@/lib/queries";
import { pluralize } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const genre = getArticlesInGenre(slug)?.genre.name;
  return { title: genre ? `${genre} articles` : "Not found" };
}

export default async function ArticleGenrePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = getArticlesInGenre(slug);
  if (!data) notFound();
  const { genre, items } = data;

  return (
    <>
      <nav className="pt-8">
        <Link href="/articles" className="label transition-colors hover:text-accent">
          ← Articles
        </Link>
      </nav>

      <header className="pt-6">
        <h1 className="display text-[clamp(2.25rem,6vw,3.75rem)] font-light leading-[0.98]">{genre.name}</h1>
        <p className="data mt-4 text-[12px] text-faint">{pluralize(items.length, "article")}</p>
      </header>

      <GenreChips base="/articles" genres={countGenres(getArticles())} current={slug} />

      <section className="mt-10">
        <ArticleList articles={items} />
      </section>
    </>
  );
}
