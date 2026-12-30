import { notFound } from "next/navigation";
import { DetailBody, DetailHero, Names, Related } from "@/components/Detail";
import { AddLine, Lines } from "@/components/Lines";
import { Notes } from "@/components/Notes";
import { Section } from "@/components/Section";
import { isAdmin } from "@/lib/auth";
import { formatDate, listText } from "@/lib/format";
import { getBookBySlug, getRelated } from "@/lib/queries";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return { title: getBookBySlug((await params).slug)?.book.title ?? "Not found" };
}

export default async function BookPage({ params }: Props) {
  const data = getBookBySlug((await params).slug);
  if (!data) notFound();
  const admin = await isAdmin();
  const { item, book, more, lines } = data;
  const share = book.currentPage && book.pageCount ? Math.min(100, Math.round((book.currentPage / book.pageCount) * 100)) : null;

  return (
    <article>
      <DetailHero item={item} admin={admin} byline={<><Names list={item.by} />{book.year && `${item.by.length ? ", " : ""}${book.year}`}</>}
        when={item.state === "now" ? (book.currentPage ? `Page ${book.currentPage}${book.pageCount ? ` of ${book.pageCount}` : ""}` : `since ${formatDate(book.createdTime)}`) : book.finishedOn ? formatDate(book.finishedOn) : `Logged ${formatDate(book.createdTime)}`}>
        {item.state === "now" && share !== null && (
          <div role="progressbar" aria-label={`Read ${share}%`} aria-valuenow={share} aria-valuemin={0} aria-valuemax={100} className="mt-6 h-1.5 max-w-md overflow-hidden rounded-full bg-line-strong">
            <div className="h-full rounded-full bg-accent" style={{ width: `${share}%` }} />
          </div>
        )}
      </DetailHero>
      <DetailBody facts={[
          ["Length", book.pageCount && `${book.pageCount} pages`],
          ["Added to the archive", item.dated && formatDate(book.createdTime)],
          ["Last changed", formatDate(book.updatedAt)],
        ]}>
        {book.summary && <p className="words max-w-[56ch] text-[1.25rem] text-dim">{book.summary}</p>}
        {book.notes && <Section title="Notes" className=""><Notes text={book.notes} /></Section>}
        {(lines.length > 0 || admin) && (
          <Section title="Lines" className="">
            {lines.length > 0 && <div className="mb-6"><Lines lines={lines} /></div>}
            <AddLine source={{ kind: "book", slug: item.slug }} />
          </Section>
        )}
      </DetailBody>
      <Related items={more.length > 1 ? more : getRelated(item, 8)} title={more.length > 1 ? `More by ${listText(item.by.map((a) => a.name))}` : undefined} />
    </article>
  );
}
