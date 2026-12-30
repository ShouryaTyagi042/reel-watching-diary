import { redirect } from "next/navigation";
import { EntryForm } from "@/components/EntryForm";
import { PageHeader } from "@/components/Section";
import { isAdmin } from "@/lib/auth";
import { BLANK } from "@/lib/entry-form";
import { today } from "@/lib/format";
import { KINDS, type Kind, type State } from "@/lib/kinds";
import { readParams, type SearchParams } from "@/lib/params";
import { getSuggestions } from "@/lib/queries";

export const metadata = { title: "Add an entry" };

export default async function AddPage({ searchParams }: { searchParams: SearchParams }) {
  if (!(await isAdmin())) redirect("/signin?next=/add");
  const sp = await readParams(searchParams);
  const kind: Kind = Object.hasOwn(KINDS, sp.type ?? "") ? (sp.type as Kind) : "film";
  const state: State = sp.status === "next" || sp.status === "now" ? sp.status : "done";

  return (
    <>
      <PageHeader title="Add an entry">Only a title is needed. Everything else can be filled in later.</PageHeader>
      <EntryForm known={getSuggestions()} initial={{
        ...BLANK, kind, title: sp.title?.slice(0, 300) ?? "", status: KINDS[kind].statuses[state]!, day: state === "done" ? today() : "",
      }} />
    </>
  );
}
