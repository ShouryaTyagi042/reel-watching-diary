import Link from "next/link";
import { ArrowCounterClockwise, PencilSimple } from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";
import { Rail } from "./Card";
import { Cover } from "./Cover";
import { CoverLight } from "./CoverLight";
import { LogButton } from "./QuickLog";
import { RatingLarge } from "./Rating";
import { Section } from "./Section";
import { hrefOf, isScreen, KINDS, logTarget, statusText, type Item, type Ref } from "@/lib/kinds";

/**
 * The top of every detail page. The cover is where `PosterFlight` lands, so its
 * widths and the padding above it are mirrored in `corner()` there.
 */
export function DetailHero({ item: i, byline, when, admin, children }: {
  item: Item;
  /** Who made it and when. */
  byline: ReactNode;
  /** Your history with it, in a sentence. */
  when: ReactNode;
  admin: boolean;
  children?: ReactNode;
}) {
  const art = i.kind !== "article";
  return (
    <>
      <CoverLight src={i.cover} />
      <header className={`grid gap-7 pt-6 sm:pt-14 ${art ? "sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-14" : "max-w-[52rem]"}`}>
        {art && (
          <div data-poster-target className="w-36 rounded-cover shadow-[var(--lift)] sm:w-full sm:self-start">
            <Cover title={i.title} src={i.cover} kind={i.kind} by={i.by[0]?.name} native priority sizes="(max-width: 640px) 144px, 272px" />
          </div>
        )}
        <div className="flex min-w-0 flex-col">
          <h1 className="title-hero">{i.title}</h1>
          <p className="mt-4 text-[1.0625rem] text-dim">{byline}</p>
          {i.genres.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="Genres">
              {i.genres.map((g) => <li key={g.slug}><Link href={`/genres/${g.slug}`} className="chip !bg-surface-2/70 hover:!bg-surface-2">{g.name}</Link></li>)}
            </ul>
          )}
          <div className="mt-8 flex flex-wrap items-center gap-x-10 gap-y-5 sm:mt-auto sm:pt-10">
            {i.rating !== null && <RatingLarge value={i.rating} />}
            <div className="min-w-0">
              <p className="font-medium">{statusText(i)}</p>
              <p className="mt-0.5 text-dim">{when}</p>
            </div>
          </div>
          {admin && (
            <div className="mt-7 flex flex-wrap gap-2">
              <LogButton target={logTarget(i)} className="btn btn-primary">
                {i.state === "next" ? `Mark as ${KINDS[i.kind].statuses.done.toLowerCase()}` : i.state === "now" ? "Update progress" : i.rating === null ? "Rate it" : "Update"}
              </LogButton>
              {isScreen(i.kind) && i.state === "done" && <LogButton target={logTarget(i)} again><ArrowCounterClockwise size={16} aria-hidden /> Watched again</LogButton>}
              <Link href={`/edit${hrefOf(i)}`} className="btn"><PencilSimple size={16} aria-hidden /> Edit</Link>
            </div>
          )}
          {children}
        </div>
      </header>
    </>
  );
}

/** Names that each lead somewhere. */
export function Names({ list, base = "/people" }: { list: Ref[]; base?: string }) {
  return list.map((r, i) => (
    <span key={r.slug}>
      {i > 0 && (i === list.length - 1 ? " and " : ", ")}
      <Link href={`${base}/${r.slug}`} className="link text-text">{r.name}</Link>
    </span>
  ));
}

type Fact = [string, ReactNode];

/** The body of a detail page: what you wrote on the left, the facts on the right. Empty facts are left out. */
export function DetailBody({ children, facts }: { children: ReactNode; facts: Fact[] }) {
  const shown = facts.filter(([, v]) => v !== null && v !== undefined && v !== false && v !== "");
  return (
    <div className={`mt-16 grid gap-x-16 gap-y-14 ${shown.length ? "lg:grid-cols-[minmax(0,1fr)_17rem]" : ""}`}>
      <div className="min-w-0 space-y-16 empty:hidden">{children}</div>
      {shown.length > 0 && (
        <dl className="space-y-4 max-lg:grid max-lg:grid-cols-2 max-lg:gap-4 max-lg:space-y-0 lg:pt-1">
          {shown.map(([k, v]) => <div key={k}><dt className="label">{k}</dt><dd className="mt-0.5">{v}</dd></div>)}
        </dl>
      )}
    </div>
  );
}

/** Where you are in a series, with this one marked. */
export function SeriesRow({ item, series, title }: { item: Item; series: Item[]; title: string }) {
  if (series.length < 2) return null;
  const done = series.filter((i) => i.state === "done").length;
  return (
    <Section title={title} note={`${done} of ${series.length} ${isScreen(item.kind) ? "seen" : "finished"}`}>
      <ul className="rail gap-3 sm:gap-5">
        {series.map((i) => (
          <li key={i.id} className="w-28 sm:w-32">
            <Link href={hrefOf(i)} aria-current={i.id === item.id ? "page" : undefined} className="group block">
              <Cover title={i.title} src={i.cover} kind={i.kind} sizes="128px" className={i.state === "next" ? "opacity-55 transition-opacity group-hover:opacity-100" : ""} />
              <span className={`mt-2 block h-0.5 w-full rounded ${i.id === item.id ? "bg-accent" : "bg-transparent"}`} />
              <span className="mt-1 line-clamp-2 block text-sm font-medium leading-snug transition-colors group-hover:text-accent">{i.title}</span>
              <span className="meta">{[i.year, i.state === "next" ? "not yet" : null].filter(Boolean).join(", ")}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function Related({ items, title = "Goes well with" }: { items: Item[]; title?: string }) {
  if (items.length < 2) return null;
  return <Section title={title}><Rail items={items} /></Section>;
}
