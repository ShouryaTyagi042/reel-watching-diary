import { notFound, redirect } from "next/navigation";
import { EntryForm } from "@/components/EntryForm";
import { PageHeader } from "@/components/Section";
import { isAdmin } from "@/lib/auth";
import { BLANK, type EntryValues } from "@/lib/entry-form";
import { hrefOf } from "@/lib/kinds";
import type { Item } from "@/lib/kinds";
import { getArticleBySlug, getBookBySlug, getGameBySlug, getMovieBySlug, getSuggestions } from "@/lib/queries";

export const metadata = { title: "Edit" };

type Params = { shelf: string; slug: string };

export default async function EditPage({ params }: { params: Promise<Params> }) {
  const at = await params;
  if (!(await isAdmin())) redirect(`/signin?next=/edit/${at.shelf}/${encodeURIComponent(at.slug)}`);
  const found = read(at);
  if (!found) notFound();
  return (
    <>
      <PageHeader title={`Edit ${found.item.title}`} />
      <EntryForm key={hrefOf(found.item)} known={getSuggestions()} initial={found.values} slug={at.slug} cover={found.item.cover} />
    </>
  );
}

const text = (v: string | number | null) => (v === null ? "" : `${v}`);

/** The row itself rather than the listing version of it, which trims notes. */
function read({ shelf, slug }: Params): { item: Item; values: EntryValues } | null {
  const common = (item: Item, row: { notes: string | null }) => ({
    ...BLANK, kind: item.kind, title: item.title, status: item.status ?? "", rating: text(item.rating),
    genres: item.genres.map((g) => g.name), makers: item.by.map((r) => r.name), year: text(item.year), notes: row.notes ?? "",
  });
  if (shelf === "movies") {
    const d = getMovieBySlug(slug);
    return d && { item: d.item, values: {
      ...common(d.item, d.movie), day: d.movie.watchedOn ?? "", inCinema: d.movie.watchedInTheatre, series: d.movie.seriesName ?? "",
      cast: d.cast.map((c) => (c.role ? `${c.name} as ${c.role}` : c.name)),
    } };
  }
  if (shelf === "books") {
    const d = getBookBySlug(slug);
    return d && { item: d.item, values: { ...common(d.item, d.book), day: d.book.finishedOn ?? "", summary: d.book.summary ?? "", page: text(d.book.currentPage), pages: text(d.book.pageCount) } };
  }
  if (shelf === "games") {
    const d = getGameBySlug(slug);
    return d && { item: d.item, values: {
      ...common(d.item, d.game), day: d.game.finishedOn ?? "", summary: d.game.summary ?? "", hours: text(d.game.hours), platform: d.game.platform ?? "",
      series: d.game.series ?? "", publishers: d.publishers.map((p) => p.name),
    } };
  }
  if (shelf === "articles") {
    const d = getArticleBySlug(slug);
    return d && { item: d.item, values: { ...common(d.item, d.article), day: d.article.finishedOn ?? "", summary: d.article.summary ?? "", url: d.article.url ?? "", site: d.article.site ?? "", publishedOn: d.article.publishedOn ?? "" } };
  }
  return null;
}
