import { notFound } from "next/navigation";
import { ArrowSquareOut } from "@phosphor-icons/react/dist/ssr";
import { DetailBody, DetailHero, Names, Related } from "@/components/Detail";
import { AddLine, Lines } from "@/components/Lines";
import { Notes } from "@/components/Notes";
import { Section } from "@/components/Section";
import { isAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { getArticleBySlug, getRelated } from "@/lib/queries";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return { title: getArticleBySlug((await params).slug)?.article.title ?? "Not found" };
}

export default async function ArticlePage({ params }: Props) {
  const data = getArticleBySlug((await params).slug);
  if (!data) notFound();
  const admin = await isAdmin();
  const { item, article, more, lines } = data;
  return (
    <article>
      <DetailHero item={item} admin={admin} byline={<><Names list={item.by} />{article.site && `${item.by.length ? ", " : ""}${article.site}`}</>}
        when={article.finishedOn ? formatDate(article.finishedOn) : `Saved ${formatDate(article.createdTime)}`}>
        {article.url && <div className="mt-6"><a href={article.url} target="_blank" rel="noreferrer" className="btn"><ArrowSquareOut size={16} aria-hidden /> Read the original</a></div>}
      </DetailHero>
      <DetailBody facts={[["Published by", article.site], ["Published", formatDate(article.publishedOn)], ["Saved", item.dated && formatDate(article.createdTime)]]}>
        {article.summary && <p className="words max-w-[56ch] text-[1.25rem] text-dim">{article.summary}</p>}
        {article.notes && <Section title="Notes" className=""><Notes text={article.notes} /></Section>}
        {(lines.length > 0 || admin) && (
          <Section title="Lines" className="">
            {lines.length > 0 && <div className="mb-6"><Lines lines={lines} /></div>}
            <AddLine source={{ kind: "article", slug: item.slug }} />
          </Section>
        )}
      </DetailBody>
      <Related items={more.length > 1 ? more : getRelated(item, 6)} />
    </article>
  );
}
