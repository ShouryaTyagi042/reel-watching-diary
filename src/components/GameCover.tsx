import Image from "next/image";

/**
 * Box art in its well. Game covers run squarer than film posters, so the well
 * is 3:4 rather than 2:3. Without art, the title is set as type.
 */
export function GameCover({
  title,
  path,
  sizes = "(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 220px",
  priority = false,
  className = "",
}: {
  title: string;
  path?: string | null;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  if (!path) {
    return (
      <div className={`well flex aspect-[3/4] items-end p-3 ${className}`} role="img" aria-label={`No artwork for ${title}`}>
        <div>
          <div className="display text-[17px] text-dim">{title}</div>
          <div className="label mt-1.5">no artwork</div>
        </div>
      </div>
    );
  }
  return (
    <div className={`well relative aspect-[3/4] overflow-hidden ${className}`}>
      <Image src={path} alt={`${title} cover art`} fill sizes={sizes} priority={priority} className="object-cover" />
    </div>
  );
}
