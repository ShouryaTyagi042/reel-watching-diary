import Image from "next/image";

/**
 * The light a cover throws on the page it heads.
 *
 * A tiny copy of the artwork, blurred past recognition and faded into the
 * background, so each page takes the colour of the thing it is about. It is
 * the only colour in the interface that is not the accent.
 */
export function CoverLight({ src }: { src: string | null | undefined }) {
  if (!src) return null;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem] overflow-hidden [mask-image:linear-gradient(to_bottom,black_10%,transparent)]"
    >
      <Image src={src} alt="" fill sizes="64px" className="scale-150 object-cover blur-[64px] saturate-150" style={{ opacity: "var(--light-opacity)" }} />
    </div>
  );
}
