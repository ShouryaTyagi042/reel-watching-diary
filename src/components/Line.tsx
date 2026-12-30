import Link from "next/link";
import { hrefOf } from "@/lib/kinds";
import type { Line } from "@/lib/queries";

/** One line, set as the thing worth looking at. */
export function BigLine({ line }: { line: Line }) {
  return (
    <figure className="max-w-[46rem]">
      <blockquote className="words text-[clamp(1.5rem,1.1rem+1.8vw,2.375rem)] leading-[1.25] tracking-[-0.015em] text-balance">“{line.text}”</blockquote>
      <figcaption className="meta mt-4">
        {line.saidBy}{line.saidBy && line.source && ", "}
        {line.source && <Link href={hrefOf(line.source)} className="link">{line.source.title}</Link>}
      </figcaption>
    </figure>
  );
}
