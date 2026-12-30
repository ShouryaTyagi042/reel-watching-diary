import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { getImportReport, isEmpty } from "@/lib/queries";
import { EmptyArchive, PageHeader, Section } from "@/components/Section";
import { formatDateTime, pluralize } from "@/lib/format";

export const metadata = { title: "Import report" };

const SEVERITY: Record<string, string> = { error: "Error", warning: "Check", info: "Note" };

/** Groups of counters, in the order they matter when auditing an import. */
const GROUPS: { title: string; keys: [string, string][] }[] = [
  {
    title: "Records",
    keys: [
      ["moviesInExport", "Records in the source"],
      ["moviesInserted", "Inserted"],
      ["moviesUpdated", "Updated"],
      ["moviesSkipped", "Skipped"],
      ["duplicateTitles", "Duplicate title collisions"],
    ],
  },
  {
    title: "Linked databases",
    keys: [
      ["genresInserted", "Genres"],
      ["actorsInserted", "Actors"],
      ["directorsInserted", "Directors"],
      ["quotesInserted", "Quotes"],
      ["shotsInserted", "Movie shots"],
    ],
  },
  {
    title: "Posters",
    keys: [
      ["postersByContentHash", "Matched by identical bytes"],
      ["postersFromExport", "Taken from the export’s cover"],
      ["postersBySlug", "Matched by filename"],
      ["postersExternalUrlOnly", "Remote cover URL only"],
      ["moviesWithoutPoster", "No poster at all"],
      ["thumbnailsUnmatched", "Thumbnails matching no record"],
    ],
  },
  {
    title: "Cinemas",
    keys: [
      ["cinemaVisits", "Cinema visits (Theatre = Yes)"],
      ["cinemaVisitsWithVenue", "Placed at a derived venue"],
      ["venuesDerived", "Distinct venues from photo GPS"],
    ],
  },
];

export default async function DataHealthPage() {
  // For the owner only: one is a form, the other exposes file paths.
  if (!(await isAdmin())) redirect("/signin?next=/data-health");

  if (isEmpty()) return <EmptyArchive />;

  const { runAt, stats, issues } = getImportReport();
  const counts = { error: 0, warning: 0, info: 0 } as Record<string, number>;
  issues.forEach((i) => { counts[i.severity] = (counts[i.severity] ?? 0) + 1; });

  const byKind = issues.reduce<Record<string, typeof issues>>((acc, i) => {
    (acc[i.kind] ??= []).push(i);
    return acc;
  }, {});

  return (
    <>
      <PageHeader title="Import report">
        Every record that came in from the original collection, what was ambiguous about it, and what was left alone rather than guessed at.
        {runAt && <> Last run {formatDateTime(runAt.replace(" ", "T") + "Z") ?? runAt}.</>}
      </PageHeader>

      {stats && (
        <div className="mt-12 grid gap-x-14 gap-y-10 md:grid-cols-2">
          {GROUPS.map((g) => (
            <section key={g.title}>
              <h2 className="title-section mb-3">{g.title}</h2>
              <dl>
                {g.keys.map(([key, label]) => (
                  <div key={key} className="flex justify-between gap-6 border-t border-line py-2">
                    <dt className="text-dim">{label}</dt><dd className="tabular-nums">{stats[key] ?? 0}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      )}

      <Section title="Findings" note={`${pluralize(counts.error ?? 0, "error")}, ${counts.warning ?? 0} to check, ${pluralize(counts.info ?? 0, "note")}`}>
        {issues.length === 0 ? <p className="text-dim">Every record, poster and relation resolved cleanly.</p> : (
          <div className="space-y-3">
            {Object.entries(byKind).map(([kind, list]) => (
              <details key={kind} className="panel px-5 py-3.5" open={list.some((i) => i.severity === "error")}>
                <summary className="font-medium"><span className="inline-block first-letter:uppercase">{kind.replace(/-/g, " ")}</span> <span className="meta font-normal">{list.length}</span></summary>
                <ul className="mt-3">
                  {list.map((i) => (
                    <li key={i.id} className="grid gap-x-5 border-t border-line py-3 sm:grid-cols-[4rem_minmax(0,1fr)]">
                      <span className={`text-sm ${i.severity === "error" ? "text-danger" : "text-faint"}`}>{SEVERITY[i.severity] ?? "Note"}</span>
                      <div className="min-w-0">{i.subject && <p className="[overflow-wrap:anywhere]">{i.subject}</p>}<p className="meta [overflow-wrap:anywhere]">{i.detail}</p></div>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        )}
      </Section>

      <Section title="Running the import again">
        <p className="max-w-[62ch] text-dim">It matches on record ids, so it can be run as often as you like without duplicating anything. Entries added here are never touched by it.</p>
        <pre className="panel mt-4 w-fit max-w-full overflow-x-auto px-4 py-3 font-mono text-sm">npm run import</pre>
      </Section>
    </>
  );
}
