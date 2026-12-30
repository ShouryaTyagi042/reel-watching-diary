"use client";

import { Check, PencilSimple } from "@phosphor-icons/react";
import { useShell } from "./Shell";
import { KINDS, stateOf, type LogTarget } from "@/lib/kinds";

/**
 * The one-press way in to logging, on a cover. Shown on hover where there is a
 * pointer. On a touch screen only things still to finish carry it, so a wall of
 * finished ones is not a wall of buttons. Only the owner gets it.
 */
export function QuickLog({ target }: { target: LogTarget }) {
  const { admin, log } = useShell();
  if (!admin) return null;
  const next = stateOf(target.kind, target.status) === "next";
  const label = next ? `Mark ${target.title} as ${KINDS[target.kind].statuses.done.toLowerCase()}` : `Update ${target.title}`;
  return (
    <button
      type="button"
      onClick={() => log(target)}
      aria-label={label}
      title={label}
      className={`absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-full bg-black/75 text-white opacity-0 transition-[opacity,background-color] hover:bg-accent hover:text-on-accent focus-visible:opacity-100 group-hover:opacity-100 ${next ? "[@media(hover:none)]:opacity-100" : "[@media(hover:none)]:hidden"}`}
    >
      {next ? <Check size={16} weight="bold" /> : <PencilSimple size={15} weight="bold" />}
    </button>
  );
}

/** The same, as a labelled button. */
export function LogButton({ target, again, children, className = "btn" }: {
  target: LogTarget; again?: boolean; children: React.ReactNode; className?: string;
}) {
  const { admin, log } = useShell();
  if (!admin) return null;
  return <button type="button" onClick={() => log(target, again)} className={className}>{children}</button>;
}
