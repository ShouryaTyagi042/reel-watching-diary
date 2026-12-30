import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleList } from "@/components/ArticleList";
import { getArticlesByAuthor } from "@/lib/queries";
import { pluralize } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: getArticlesByAuthor(slug)?.author.name ?? "Not found" };
}

export default async function ArticleAuthorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = getArticlesByAuthor(slug);
  if (!data) notFound();
  const { author, articles } = data;

  return (
    <>
      <nav className="pt-8">
        <Link href="/articles" className="label transition-colors hover:text-accent">
          ← Articles
        </Link>
      </nav>

      <header className="pt-6">
        <p className="label">Author</p>
        <h1 className="mt-2 display text-[clamp(2.25rem,6vw,3.75rem)] font-light leading-[0.98]">{author.name}</h1>
        <p className="data mt-4 text-[12px] text-faint">{pluralize(articles.length, "article")}</p>
      </header>

      <section className="mt-10">
        <ArticleList articles={articles} />
      </section>
    </>
  );
}
