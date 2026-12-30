import Link from "next/link";

export interface Tab { href: string; label: string; on: boolean; count?: number }

/** A row of choices that are addresses, so each can be linked to and gone back from. */
export function Tabs({ label, tabs, className = "" }: { label: string; tabs: Tab[]; className?: string }) {
  return (
    <nav aria-label={label} className={`rail gap-2 ${className}`}>
      {tabs.map((t) => (
        <Link key={t.label} href={t.href} scroll={false} aria-current={t.on ? "page" : undefined} className="chip">
          {t.label}
          {t.count !== undefined && <span className="tabular-nums opacity-60">{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
