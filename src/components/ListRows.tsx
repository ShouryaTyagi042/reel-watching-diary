import Link from "next/link";
import { Cover } from "./Cover";
import { Rating } from "./Rating";
import { formatDate } from "@/lib/format";
import { creditLine, hoursText, hrefOf, KINDS, statusText, type Item } from "@/lib/kinds";

/** The archive as a table: more to read, less to look at. */
export function ListRows({ items }: { items: Item[] }) {
  return (
    <ul>
      {items.map((i) => (
        <li key={i.id} className="border-t border-line first:border-t-0">
          <Link href={hrefOf(i)} className="group grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-4 rounded-control py-2.5 md:grid-cols-[2.5rem_minmax(0,1.6fr)_minmax(0,1fr)_8rem_3rem]">
            <Cover title={i.title} src={i.cover} kind={i.kind} sizes="40px" />
            <span className="min-w-0">
              <span className="block truncate font-medium transition-colors group-hover:text-accent">{i.title}</span>
              <span className="meta block truncate">{creditLine(i)}</span>
            </span>
            <span className="meta hidden truncate md:block">
              {[statusText(i), hoursText(i.hours), i.inCinema ? "in a cinema" : null, i.kind === "show" ? KINDS.show.one : null].filter(Boolean).join(", ")}
            </span>
            <span className="meta hidden tabular-nums md:block">{i.state === "next" ? "" : formatDate(i.date)}</span>
            <span className="text-right"><Rating value={i.rating} /></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
