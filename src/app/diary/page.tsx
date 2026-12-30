import Link from "next/link";
import { CalendarDots, CaretLeft, CaretRight, Rows } from "@phosphor-icons/react/dist/ssr";
import { Calendar, Day } from "@/components/Diary";
import { Empty, EmptyArchive, PageHeader } from "@/components/Section";
import { Tabs } from "@/components/Tabs";
import { byMonth, DIARY_FILTERS, filterOf, tallyText, type DiaryFilter } from "@/lib/diary";
import { formatMonth, today } from "@/lib/format";
import { getDiary } from "@/lib/items";
import { isEmpty } from "@/lib/queries";
import { readParams, withParams, type SearchParams } from "@/lib/params";

export const metadata = { title: "Diary" };

/** Everything that happened, in the order it happened. */
export default async function DiaryPage({ searchParams }: { searchParams: SearchParams }) {
  if (isEmpty()) return <EmptyArchive />;
  const sp = await readParams(searchParams);
  const to = (change: Record<string, string | undefined>) => withParams("/diary", sp, change);

  const filter = sp.show && Object.hasOwn(DIARY_FILTERS, sp.show) ? (sp.show as DiaryFilter) : null;
  const all = getDiary();
  const events = filter ? all.filter((e) => filterOf(e) === filter) : all;
  const years = [...new Set(all.map((e) => e.date.slice(0, 4)))];
  const calendar = sp.view === "calendar";

  const filters = (
    <Tabs label="Show" tabs={[
      { href: to({ show: undefined }), label: "Everything", on: !filter },
      ...Object.entries(DIARY_FILTERS).map(([k, label]) => ({ href: to({ show: k }), label, on: filter === k })),
    ]} />
  );
  const views = (
    <div className="flex shrink-0 gap-1 rounded-control bg-surface p-1">
      {[{ on: !calendar, label: "Timeline", icon: Rows, href: to({ view: undefined, month: undefined }) },
        { on: calendar, label: "Calendar", icon: CalendarDots, href: to({ view: "calendar", year: undefined }) }].map((v) => (
        <Link key={v.label} href={v.href} aria-current={v.on ? "page" : undefined}
          className={`flex min-h-9 items-center gap-2 rounded-md px-3 text-sm transition-colors ${v.on ? "bg-surface-2 text-text" : "text-dim hover:text-text"}`}>
          <v.icon size={16} aria-hidden /> {v.label}
        </Link>
      ))}
    </div>
  );

  if (calendar) {
    const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.month ?? "") ? sp.month : (events[0]?.date ?? today()).slice(0, 7);
    const mine = events.filter((e) => e.date.startsWith(month));
    return (
      <>
        <PageHeader title="Diary" action={views}>What happened, and when.</PageHeader>
        <div className="mt-8">{filters}</div>
        <div className="mb-6 mt-10 flex items-center justify-between gap-4">
          <div>
            <h2 className="title-section">{formatMonth(`${month}-01`)}</h2>
            <p className="meta mt-1">{tallyText(mine) || "Nothing recorded"}</p>
          </div>
          <div className="flex gap-1">
            <Link href={to({ month: shift(month, -1) })} scroll={false} aria-label="Previous month" className="btn-icon h-11 w-11 bg-surface"><CaretLeft size={17} /></Link>
            <Link href={to({ month: shift(month, 1) })} scroll={false} aria-label="Next month" className="btn-icon h-11 w-11 bg-surface"><CaretRight size={17} /></Link>
          </div>
        </div>
        <Calendar month={month} events={mine} />
      </>
    );
  }

  const year = years.includes(sp.year ?? "") ? sp.year : years[0] ?? today().slice(0, 4);
  const months = byMonth(events.filter((e) => e.date.startsWith(year)));
  return (
    <>
      <PageHeader title="Diary" action={views}>What happened, and when.</PageHeader>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {filters}
        {years.length > 1 && <Tabs label="Year" tabs={years.map((y) => ({ href: to({ year: y }), label: y, on: y === year }))} />}
      </div>

      {months.length === 0 && <Empty title="Nothing here yet">No {filter && DIARY_FILTERS[filter].toLowerCase()} entries in {year}.</Empty>}
      {months.map((m) => (
        <section key={m.key} id={`m-${m.key}`} className="mt-12 grid scroll-mt-6 gap-x-10 gap-y-5 lg:grid-cols-[13rem_minmax(0,46rem)]">
          <div className="lg:sticky lg:top-10 lg:self-start">
            <h2 className="title-section">{m.title}</h2>
            <p className="meta mt-1">{m.summary}</p>
          </div>
          <ol>{m.days.map((d) => <Day key={d.date} day={d} />)}</ol>
        </section>
      ))}
    </>
  );
}

function shift(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
