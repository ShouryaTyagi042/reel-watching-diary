import Image from "next/image";
import Link from "next/link";

const initials = (name: string) =>
  name.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();

/** A headshot in a circle, or initials when there is no photo of them. */
export function Face({ name, photo, size, className = "" }: { name: string; photo: string | null; size: number; className?: string }) {
  return (
    <span
      className={`well relative block aspect-square shrink-0 !rounded-full ${className}`}
      style={{ width: size }}
    >
      {photo ? (
        <Image src={photo} alt="" fill sizes={`${size}px`} className="object-cover object-[50%_20%]" />
      ) : (
        <span aria-hidden className="grid h-full w-full place-items-center font-display font-semibold text-faint" style={{ fontSize: Math.max(12, size * 0.32) }}>
          {initials(name)}
        </span>
      )}
    </span>
  );
}

/** A face with a name and what they did, side by side. The way credits are listed. */
export function PersonRow({ name, slug, photo, detail, size = 48 }: {
  name: string; slug: string; photo: string | null; detail?: string | null; size?: number;
}) {
  return (
    <Link href={`/people/${slug}`} className="group flex min-w-0 items-center gap-3 rounded-control py-1.5">
      <Face name={name} photo={photo} size={size} />
      <span className="min-w-0">
        <span className="block truncate font-medium transition-colors group-hover:text-accent">{name}</span>
        {detail && <span className="meta block truncate">{detail}</span>}
      </span>
    </Link>
  );
}
