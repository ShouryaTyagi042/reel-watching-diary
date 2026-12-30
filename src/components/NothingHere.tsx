import Link from "next/link";
import type { ReactNode } from "react";

/** An address that leads nowhere, with somewhere to go instead. */
export function NothingHere({ title, href, action, children }: { title: string; href: string; action: string; children: ReactNode }) {
  return (
    <div className="grid min-h-[60dvh] place-content-center text-center">
      <h1 className="title-page">{title}</h1>
      <p className="mx-auto mt-3 max-w-[44ch] text-dim">{children}</p>
      <div className="mt-7"><Link href={href} className="btn">{action}</Link></div>
    </div>
  );
}
