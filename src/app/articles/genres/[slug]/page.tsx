import { permanentRedirect } from "next/navigation";

/** Genres are one page across every kind of thing now. Old addresses lead there. */
export default async function Moved({ params }: { params: Promise<{ slug: string }> }) {
  permanentRedirect(`/genres/${encodeURIComponent((await params).slug)}`);
}
