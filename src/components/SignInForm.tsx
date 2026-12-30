"use client";

import { useState } from "react";
import { LockSimple } from "@phosphor-icons/react";

/**
 * Sign in.
 *
 * On success this does a full page load rather than a router refresh. The
 * session is a property of the whole app, not of one route, and a soft
 * navigation can leave cached router entries rendered as though nobody signed
 * in.
 */
export function SignInForm({ next }: { next: string }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(json?.error ?? "That did not work.");
      window.location.assign(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not work.");
      setPassword("");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 max-w-sm">
      <label className="block">
        <span className="label mb-2 block">Password</span>
        <div className="relative">
          <LockSimple
            size={16}
            aria-hidden
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
            autoComplete="current-password"
            required
            className="field !pl-10"
          />
        </div>
      </label>

      {error && (
        <p role="alert" className="mt-4 text-danger">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy || !password}
        className="btn btn-primary mt-5 min-h-11 w-full"
      >
        {busy ? "Checking" : "Sign in"}
      </button>
    </form>
  );
}
