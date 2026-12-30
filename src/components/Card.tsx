import Link from "next/link";
import { FilmReel } from "@phosphor-icons/react/dist/ssr";
import { Cover } from "./Cover";
import { Rating } from "./Rating";
import { QuickLog } from "./QuickLog";
import { creditLine, hoursText, hrefOf, isScreen, logTarget, statusText, type Item } from "@/lib/kinds";

/**
 * One thing on a wall or a shelf: its cover, its name, and one line about it.
 *
 * The line depends on what it is. A film gives its year, a book its author, a
 * game the hours it took. Status appears only when it says something, so a wall
 * of finished things stays quiet.
 */
export function Card({ item, detail, native = false, priority = false, sizes }: {
  item: Item;
  /** Replaces the usual line. */
  detail?: string;
  native?: boolean;
  priority?: boolean;
  sizes?: string;
}) {
  const line = detail ?? cardLine(item);
  return (
    <div className="group relative">
      <Link href={hrefOf(item)} data-tile="" className="block rounded-cover">
        <span className="relative block transition-transform duration-200 ease-out group-hover:-translate-y-1">
          <Cover title={item.title} src={item.cover} kind={item.kind} by={item.by[0]?.name ?? item.site ?? ""} native={native} priority={priority} sizes={sizes} />
          {item.inCinema && (
            <span title="Seen in a cinema" className="absolute bottom-1.5 left-1.5 grid h-6 w-6 place-items-center rounded-full bg-black/70 text-white">
              <FilmReel size={13} weight="fill" aria-hidden />
              <span className="sr-only">Seen in a cinema</span>
            </span>
          )}
        </span>
        <span className="mt-2.5 line-clamp-2 block text-[0.875rem] font-medium leading-snug transition-colors group-hover:text-accent">
          {item.title}
        </span>
        <span className="mt-1 flex items-center justify-between gap-2">
          <span className="meta truncate">{line}</span>
          <Rating value={item.rating} />
        </span>
      </Link>
      <QuickLog target={logTarget(item)} />
    </div>
  );
}

export function cardLine(i: Item): string {
  if (i.state === "now" || i.state === "left") return statusText(i);
  if (i.kind === "game") return hoursText(i.hours) ?? (i.year ? `${i.year}` : "");
  if (isScreen(i.kind)) return i.year ? `${i.year}` : "";
  return creditLine(i);
}

export function Wall({ items, native, priority = 0 }: { items: Item[]; native?: boolean; priority?: number }) {
  return (
    <ul className="wall">
      {items.map((i, n) => <li key={i.id}><Card item={i} native={native} priority={n < priority} /></li>)}
    </ul>
  );
}

/** A single row that scrolls sideways. For a taste of something with its own page. */
export function Rail({ items, native, children }: { items: Item[]; native?: boolean; children?: React.ReactNode }) {
  return (
    <ul className="rail gap-3 sm:gap-5">
      {items.map((i) => <li key={i.id} className="w-[7.5rem] sm:w-[9rem]"><Card item={i} native={native} /></li>)}
      {children}
    </ul>
  );
}
