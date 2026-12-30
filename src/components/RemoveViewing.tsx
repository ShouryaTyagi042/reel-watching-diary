"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useShell } from "./Shell";
import { messageOf, send } from "@/lib/send";

/** Take back a viewing logged by mistake. Asks once more, in place. */
export function RemoveViewing({ slug, id, day }: { slug: string; id: string; day: string }) {
  const router = useRouter();
  const { say } = useShell();
  const [sure, setSure] = useState(false);
  async function press() {
    if (!sure) return setSure(true);
    try { await send(`/api/movies/${slug}/rewatches?id=${encodeURIComponent(id)}`, "DELETE"); say("Viewing removed"); router.refresh(); }
    catch (e) { say(messageOf(e)); }
  }
  return (
    <button type="button" onClick={press} onBlur={() => setSure(false)} className="btn btn-plain min-h-9 px-2.5 font-normal">
      {sure ? "Remove this viewing?" : "Remove"}<span className="sr-only"> {day}</span>
    </button>
  );
}
