import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { GenreLinks } from "./GenreLinks";
import { Stars } from "./Stars";
import { genreRefs, type Article } from "@/lib/queries";
import { yearOf } from "@/lib/format";

/** Articles as rows of type. The title opens the piece itself; "Notes" opens the entry. */
export function ArticleList({ articles }: { articles: Article[] }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {articles.map((a) => {
        const authors = genreRefs(a.authors);
        const genres = genreRefs(a.genres);
        return (
          <li key={a.id} className="flex flex-col gap-3 py-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
            <div className="min-w-0">
              <h3 className="text-[17px] leading-snug text-text">
                {a.url ? (
                  <a
                    href={a.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent"
                  >
                    {a.title}
                    <ArrowUpRight size={14} aria-hidden className="ml-1 inline align-baseline text-faint" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  <Link href={`/articles/${a.slug}`} className="transition-colors hover:text-accent">{a.title}</Link>
                )}
              </h3>
              <p className="mt-1.5 text-[13px] text-dim">
                {[authors.map((r) => r.name).join(", "), a.site, yearOf(a.publishedOn)].filter(Boolean).join(" · ")}
              </p>
              {a.summary && <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-dim">{a.summary}</p>}
              {genres.length > 0 && (
                <p className="mt-2 text-[12px] text-faint"><GenreLinks base="/articles" genres={genres} /></p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-5">
              <Stars value={a.ratingValue} raw={a.ratingRaw} />
              <Link href={`/articles/${a.slug}`} aria-label={`${a.notes ? "Notes" : "Details"} for ${a.title}`} className="label transition-colors hover:text-accent">
                {a.notes ? "Notes" : "Details"} →
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
