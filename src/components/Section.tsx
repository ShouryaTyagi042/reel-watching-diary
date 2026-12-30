import Link from "next/link";
import type { ReactNode } from "react";

/** The top of a page: what it is, one sentence of what is in it, and what you can do here. */
export function PageHeader({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <header data-fade className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pt-8 sm:pt-14">
      <div className="min-w-0">
        <h1 className="title-page">{title}</h1>
        {children && <p className="mt-3 max-w-[60ch] text-dim">{children}</p>}
      </div>
      {action}
    </header>
  );
}

/** A titled band of content. */
export function Section({ title, note, action, children, className = "mt-16" }: {
  title: string;
  note?: ReactNode;
  action?: { href: string; label: string };
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="mb-5 flex items-baseline justify-between gap-6">
        <h2 className="title-section">
          {title}
          {note && <span className="meta ml-3 font-sans font-normal tracking-normal">{note}</span>}
        </h2>
        {action && <Link href={action.href} className="link meta shrink-0">{action.label}</Link>}
      </div>
      {children}
    </section>
  );
}

/** Nothing here, and what to do about it. */
export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="panel mt-10 px-6 py-14 text-center">
      <h2 className="title-section">{title}</h2>
      <p className="mx-auto mt-2 max-w-[48ch] text-dim">{children}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/** Shown when the database is empty. */
export function EmptyArchive() {
  return (
    <Empty title="The archive is empty" action={<Link href="/add" className="btn btn-primary">Add the first entry</Link>}>
      Add something you have watched, read or played, or run <code className="text-text">npm run setup</code> to load an
      existing collection.
    </Empty>
  );
}
