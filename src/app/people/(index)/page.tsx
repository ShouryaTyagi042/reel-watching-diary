import Link from "next/link";
import { FilterSearch } from "@/components/Controls";
import { Face } from "@/components/Face";
import { Empty, EmptyArchive, PageHeader, Section } from "@/components/Section";
import { Tabs } from "@/components/Tabs";
import { pluralize } from "@/lib/format";
import { matchesName } from "@/lib/library";
import { readParams, withParams, type SearchParams } from "@/lib/params";
import { getCompanies, getPeople, isEmpty, roleText, type Person, type Role } from "@/lib/queries";

export const metadata = { title: "People" };

const ROLES: { key: Role; label: string }[] = [
  { key: "directed", label: "Directors" }, { key: "acted", label: "Actors" }, { key: "wrote", label: "Authors" },
];
const PER_PAGE = 120;

export default async function PeoplePage({ searchParams }: { searchParams: SearchParams }) {
  if (isEmpty()) return <EmptyArchive />;
  const sp = await readParams(searchParams);
  const to = (change: Record<string, string | undefined>) => withParams("/people", sp, { page: undefined, ...change });
  const everyone = getPeople();
  const role = ROLES.find((r) => r.key === sp.role)?.key ?? null;
  const studios = sp.role === "studios";
  const q = sp.q ?? "";

  const known = everyone.filter((p) => p.total > 0);
  const inRole = role ? known.filter((p) => p[role] > 0).sort((a, b) => b[role] - a[role]) : known;
  // Searching reaches people only known from the watchlist too.
  const list = (q ? (role ? everyone.filter((p) => p[role] > 0) : everyone) : inRole).filter((p) => matchesName(p.name, q));
  const often = q ? [] : list.filter((p) => (role ? p[role] : p.total) > 2).slice(0, 12);
  const rest = q ? list : list.filter((p) => !often.includes(p)).sort((a, b) => a.name.localeCompare(b.name));
  const pages = Math.max(1, Math.ceil(rest.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1));
  const companies = getCompanies().filter((c) => matchesName(c.name, q));

  return (
    <>
      <PageHeader title="People">{pluralize(known.length, "person", "people")} behind what you have watched and read.</PageHeader>
      <div className="mt-8 space-y-4">
        <div className="flex max-w-xl"><FilterSearch label="Search people" /></div>
        <Tabs label="Role" tabs={[
          { href: to({ role: undefined }), label: "Everyone", on: !role && !studios },
          ...ROLES.map((r) => ({ href: to({ role: r.key }), label: r.label, on: role === r.key, count: known.filter((p) => p[r.key] > 0).length })),
          { href: to({ role: "studios" }), label: "Studios", on: studios, count: getCompanies().length },
        ]} />
      </div>

      {studios ? (
        companies.length === 0 ? <Empty title="No studio by that name">Try a shorter search.</Empty> : (
          <ul className="mt-10 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {companies.map((c) => (
              <li key={c.slug}><Link href={`/games/companies/${c.slug}`} className="group flex min-h-12 items-center justify-between gap-4 border-b border-line">
                <span className="truncate font-medium transition-colors group-hover:text-accent">{c.name}</span><span className="meta">{pluralize(c.games.length, "game")}</span>
              </Link></li>
            ))}
          </ul>
        )
      ) : list.length === 0 ? (
        <Empty title="Nobody by that name" action={<Link href="/people" className="btn">Show everyone</Link>}>No one credited in the archive matches “{q}”.</Empty>
      ) : (
        <>
          {often.length > 0 && (
            <Section title="You keep meeting" className="mt-12">
              <ul className="grid grid-cols-3 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-6">
                {often.map((p) => <li key={p.slug}><Portrait p={p} count={role ? p[role] : p.total} /></li>)}
              </ul>
            </Section>
          )}
          <Section title={q ? pluralize(list.length, "match", "matches") : "A to Z"} className="mt-14">
            <ul className="grid gap-x-8 gap-y-0.5 sm:grid-cols-2 lg:grid-cols-3">
              {rest.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((p) => (
                <li key={p.slug}>
                  <Link href={`/people/${p.slug}`} className="group flex min-h-13 items-center gap-3 py-1">
                    <Face name={p.name} photo={p.photo} size={40} />
                    <span className="min-w-0"><span className="block truncate text-sm font-medium transition-colors group-hover:text-accent">{p.name}</span><span className="meta block truncate">{roleText(p)}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
            {pages > 1 && (
              <nav aria-label="Pages" className="mt-10 flex items-center justify-center gap-3">
                {page > 1 && <Link href={to({ page: `${page - 1}` })} className="btn">Previous</Link>}
                <span className="meta">Page {page} of {pages}</span>
                {page < pages && <Link href={to({ page: `${page + 1}` })} className="btn">Next</Link>}
              </nav>
            )}
          </Section>
        </>
      )}
    </>
  );
}

function Portrait({ p, count }: { p: Person; count: number }) {
  return (
    <Link href={`/people/${p.slug}`} className="group block">
      <span className="well block aspect-square w-full !rounded-full"><Face name={p.name} photo={p.photo} size={176} className="!w-full" /></span>
      <span className="mt-3 block text-center font-medium leading-snug transition-colors group-hover:text-accent">{p.name}</span>
      <span className="meta mt-0.5 block text-center">{pluralize(count, "entry", "entries")}</span>
    </Link>
  );
}
