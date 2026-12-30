import { notFound } from "next/navigation";
import { Wall } from "@/components/Card";
import { PosterFlight } from "@/components/PosterFlight";
import { PageHeader, Section } from "@/components/Section";
import { average, listText, pluralize } from "@/lib/format";
import { getCompanyBySlug } from "@/lib/queries";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return { title: getCompanyBySlug((await params).slug)?.name ?? "Not found" };
}

export default async function CompanyPage({ params }: Props) {
  const c = getCompanyBySlug((await params).slug);
  if (!c) notFound();
  const mean = average(c.games.map((g) => g.rating));
  // Most studios here either made or published everything; two headings would repeat the same covers.
  const only = c.published.filter((g) => !c.developed.includes(g));
  return (
    <PosterFlight>
      <PageHeader title={c.name}>
        {listText([pluralize(c.games.length, "game"), ...(c.hours ? [`${Math.round(c.hours)} hours`] : []), ...(mean !== null ? [`an average of ${mean.toFixed(1)}`] : [])])}.
      </PageHeader>
      {c.developed.length > 0 && <Section title="Developed" className="mt-12"><Wall items={c.developed} native /></Section>}
      {only.length > 0 && <Section title="Published" className="mt-12"><Wall items={only} native /></Section>}
    </PosterFlight>
  );
}
