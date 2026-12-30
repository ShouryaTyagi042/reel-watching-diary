/** A page of covers, while it loads: the same grid, unlit. */
export function WallSkeleton({ rows = 24 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading" className="animate-pulse">
      <div className="pt-8 sm:pt-14"><div className="h-11 w-56 rounded bg-surface-2" /><div className="mt-3 h-4 w-72 max-w-full rounded bg-surface" /></div>
      <div className="mt-8 h-11 rounded-control bg-surface" />
      <div className="wall mt-12">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i}><div className="aspect-[2/3] rounded-cover bg-surface" /><div className="mt-2.5 h-3.5 w-3/4 rounded bg-surface" /></div>
        ))}
      </div>
    </div>
  );
}
