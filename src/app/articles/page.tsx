import Link from "next/link";
import { ArrowSquareOut } from "@phosphor-icons/react/dist/ssr";
import { FilterSearch } from "@/components/Controls";
import { LogButton } from "@/components/QuickLog";
import { Rating } from "@/components/Rating";
import { Empty, PageHeader, Section } from "@/components/Section";
import { isAdmin } from "@/lib/auth";
import { formatDate, pluralize } from "@/lib/format";
import { getItems } from "@/lib/items";
import { hrefOf, logTarget, type Item } from "@/lib/kinds";
import { matches } from "@/lib/library";
import { readParams, type SearchParams } from "@/lib/params";

export const metadata = { title: "Articles" };

export default async function ArticlesPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await readParams(searchParams);
  const admin = await isAdmin();
  const all = getItems().filter((i) => i.kind === "article");
  if (!all.length) {
    return <><PageHeader title="Articles" /><Empty title="No articles yet" action={admin && <Link href="/add?type=article" className="btn btn-primary">Save an article</Link>}>Pieces worth reading, and what you took from them, are kept here.</Empty></>;
  }
  const list = all.filter((i) => matches(i, sp.q ?? ""));
  const groups: [string, Item[]][] = [
    ["Reading", list.filter((i) => i.state === "now")],
    ["To read", list.filter((i) => i.state === "next")],
    ["Read", list.filter((i) => i.state === "done")],
  ];
  return (
    <>
      <PageHeader title="Articles" action={admin && <Link href="/add?type=article" className="btn">Save an article</Link>}>{pluralize(all.length, "piece")} worth keeping.</PageHeader>
      {all.length > 5 && <div className="mt-8 flex max-w-xl"><FilterSearch label="Search articles, authors and publications" /></div>}
      {list.length === 0 && <Empty title="Nothing matches" action={<Link href="/articles" className="btn">Clear search</Link>}>No article matches “{sp.q}”.</Empty>}
      {groups.map(([title, items]) => items.length > 0 && (
        <Section key={title} title={title} className="mt-14">
          <ul className="max-w-[52rem]">{items.map((i) => <li key={i.id} className="border-t border-line py-7 first:border-t-0 first:pt-0"><Piece item={i} /></li>)}</ul>
        </Section>
      ))}
    </>
  );
}

function Piece({ item: i }: { item: Item }) {
  return (
    <article>
      <div className="flex items-start justify-between gap-6">
        <h3 className="display text-[1.625rem] leading-tight"><Link href={hrefOf(i)} className="transition-colors hover:text-accent">{i.title}</Link></h3>
        <span className="pt-2"><Rating value={i.rating} /></span>
      </div>
      <p className="meta mt-2">{[i.by.map((a) => a.name).join(", "), i.site, formatDate(i.publishedOn)].filter(Boolean).join(", ")}</p>
      {i.summary && <p className="words mt-3 line-clamp-3 max-w-[62ch] text-[1.125rem] text-dim">{i.summary}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {i.url && <a href={i.url} target="_blank" rel="noreferrer" className="btn min-h-9 px-3"><ArrowSquareOut size={15} aria-hidden /> Read it{i.site && ` on ${i.site}`}</a>}
        <LogButton target={logTarget(i)} className="btn btn-plain min-h-9 px-3">Update</LogButton>
      </div>
    </article>
  );
}
