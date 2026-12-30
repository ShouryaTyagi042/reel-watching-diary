import { Star } from "@phosphor-icons/react/dist/ssr";
import { RATING_MAX } from "@/lib/format";

/** A rating in passing: a star and the number out of ten. Unrated things say nothing. */
export function Rating({ value, className = "" }: { value: number | null; className?: string }) {
  if (value === null) return null;
  return (
    <span className={`data inline-flex shrink-0 items-center gap-1 text-[0.8125rem] font-medium leading-none text-text ${className}`}>
      <Star size={11} weight="fill" aria-hidden className="text-accent" />
      <span className="sr-only">Rated </span>
      {value}
      <span className="sr-only"> out of {RATING_MAX}</span>
    </span>
  );
}

/** A rating as the headline fact, on the page of the thing rated. */
export function RatingLarge({ value }: { value: number }) {
  return (
    <div>
      <p className="flex items-baseline gap-1">
        <span className="sr-only">Rated {value} out of {RATING_MAX}</span>
        <span aria-hidden className="display text-[3.25rem] leading-none tabular-nums">{value}</span>
        <span aria-hidden className="text-faint">/{RATING_MAX}</span>
      </p>
      <span aria-hidden className="mt-2.5 flex gap-[3px]">
        {Array.from({ length: RATING_MAX }, (_, i) => (
          <span key={i} className={`h-1 w-2.5 rounded-full ${i < Math.round(value) ? "bg-accent" : "bg-line-strong"}`} />
        ))}
      </span>
    </div>
  );
}
