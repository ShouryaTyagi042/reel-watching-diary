import Link from "next/link";
import { Cover } from "./Cover";
import { LogButton } from "./QuickLog";
import { hoursText, hrefOf, KINDS, logTarget, statusText, type Item } from "@/lib/kinds";

/** Something under way: how far in, and a way to say you got further. */
export function InProgress({ item: i }: { item: Item }) {
  const share = i.page && i.pages ? Math.min(100, Math.round((i.page / i.pages) * 100)) : null;
  const where =
    i.kind === "book" && i.page ? `Page ${i.page}${i.pages ? ` of ${i.pages}` : ""}`
    : i.kind === "game" && i.hours ? `${hoursText(i.hours)} in`
    : statusText(i);
  return (
    <article className="flex items-center gap-4">
      <Link href={hrefOf(i)} tabIndex={-1} aria-hidden className="w-14 shrink-0"><Cover title={i.title} src={i.cover} kind={i.kind} sizes="56px" /></Link>
      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-2 font-medium leading-snug"><Link href={hrefOf(i)} className="transition-colors hover:text-accent">{i.title}</Link></h3>
        <p className="meta mt-0.5 truncate">{where}</p>
        {share !== null && (
          <div role="progressbar" aria-label={`Read ${share}%`} aria-valuenow={share} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-1 max-w-48 overflow-hidden rounded-full bg-line-strong">
            <div className="h-full rounded-full bg-accent" style={{ width: `${share}%` }} />
          </div>
        )}
      </div>
      <LogButton target={logTarget(i)} className="btn btn-plain min-h-10 px-3" >Update<span className="sr-only"> {i.title}, {KINDS[i.kind].one}</span></LogButton>
    </article>
  );
}
