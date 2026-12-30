import { permanentRedirect } from "next/navigation";

/** Authors are people like any other now. Old addresses lead there. */
export default async function Moved({ params }: { params: Promise<{ slug: string }> }) {
  permanentRedirect(`/people/${encodeURIComponent((await params).slug)}`);
}
