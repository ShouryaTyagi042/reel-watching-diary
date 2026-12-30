"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Naming a cinema.
 *
 * A cinema can be placed from photo GPS but not named, nothing in the data
 * carries a name. This is the one field the diary asks its owner to fill in, and
 * it survives re-imports.
 */
export function VenueNameForm({ id, name }: { id: string; name: string | null }) {
  const router = useRouter();
  const [value, setValue] = useState(name ?? "");
  const [editing, setEditing] = useState(!name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(next: string | null) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/venues/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: next }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "The name could not be saved.");
      }
      setEditing(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The name could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setEditing(true)}
 className="btn btn-plain min-h-9 px-3 first:-ml-3"
        >
          Rename this cinema
        </button>
        {name && (
          <button
            type="button"
            onClick={() => { setValue(""); save(null); }}
 className="btn btn-plain min-h-9 px-3 first:-ml-3"
          >
            Remove name
          </button>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); save(value.trim() || null); }}
 className="flex flex-wrap items-center gap-2"
    >
      <label className="sr-only" htmlFor={`venue-name-${id}`}>Cinema name</label>
      <input
        id={`venue-name-${id}`}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="What is this cinema called?"
        maxLength={120}
        autoFocus
 className="field min-w-0 flex-1 sm:max-w-sm"
      />
      <button
        type="submit"
        disabled={saving}
 className="btn btn-primary min-h-11"
      >
        {saving ? "Saving" : "Save"}
      </button>
      {name !== null && (
        <button
          type="button"
          onClick={() => { setValue(name ?? ""); setEditing(false); setError(null); }}
 className="btn btn-plain min-h-11"
        >
          Cancel
        </button>
      )}
      {error && <p role="alert" className="w-full text-sm text-danger">{error}</p>}
    </form>
  );
}
