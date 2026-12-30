import Link from "next/link";
import { Poster } from "./Poster";
import { Stars } from "./Stars";
import type { Book } from "@/lib/queries";

/** A grid of book covers, each with its author, year and rating. */
export function BookGrid({ books }: { books: Book[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {books.map((b) => (
        <li key={b.id}>
          <Link href={`/books/${b.slug}`} className="group block">
            <Poster title={b.title} path={b.coverPath} className="transition-opacity group-hover:opacity-90" />
            <span className="mt-3 block text-[13px] leading-snug text-text transition-colors group-hover:text-accent">
              {b.title}
            </span>
            <span className="mt-1 block text-[12px] leading-snug text-dim">
              {b.authors.map((a) => a.name).join(", ")}
            </span>
            <span className="mt-1.5 flex items-center justify-between gap-2">
              <span className="data text-[10px] text-faint">{b.year}</span>
              <Stars value={b.ratingValue} raw={b.ratingRaw} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
