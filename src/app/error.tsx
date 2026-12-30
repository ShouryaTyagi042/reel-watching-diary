"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="grid min-h-[60dvh] place-content-center text-center">
      <h1 className="title-page">This page did not load</h1>
      <p className="mx-auto mt-3 max-w-[50ch] text-dim">
        Reel reads from a local database file. If this is the first run, it may not exist yet: run{" "}
        <code className="font-mono text-sm text-text">npm run db:migrate</code>, then try again.
      </p>
      {error.message && <pre className="panel mx-auto mt-6 max-w-full overflow-x-auto px-4 py-3 text-left font-mono text-sm text-dim">{error.message}</pre>}
      <div className="mt-7"><button type="button" onClick={reset} className="btn btn-primary">Try again</button></div>
    </div>
  );
}
