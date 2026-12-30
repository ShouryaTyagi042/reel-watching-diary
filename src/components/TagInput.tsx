"use client";

import { useId, useState } from "react";
import { X } from "@phosphor-icons/react";

/** A list of names. Enter or a comma adds one; Backspace in an empty box takes the last away. */
export function TagInput({ label, hint, values, onChange, suggestions, placeholder }: {
  label: string; hint?: string; values: string[]; onChange: (v: string[]) => void; suggestions: string[]; placeholder?: string;
}) {
  const id = useId();
  const [text, setText] = useState("");

  function add(raw: string) {
    const have = new Set(values.map((v) => v.toLowerCase()));
    const next = raw.split(",").map((v) => v.trim()).filter((v) => {
      const k = v.toLowerCase();
      if (!v || have.has(k)) return false;
      have.add(k);
      return true;
    })
      // Take the spelling already in the archive over the one just typed.
      .map((v) => suggestions.find((s) => s.toLowerCase() === v.toLowerCase()) ?? v);
    if (next.length) onChange([...values, ...next]);
    setText("");
  }

  return (
    <div>
      <label htmlFor={id} className="label mb-1.5 block">{label}</label>
      <div className="field flex flex-wrap items-center gap-1.5 !py-1.5 !pl-1.5 focus-within:!border-accent">
        {values.map((v) => (
          <span key={v} className="inline-flex min-h-8 items-center gap-1 rounded-md bg-surface-2 pl-2.5 text-sm">
            {v}
            <button type="button" onClick={() => onChange(values.filter((x) => x !== v))} aria-label={`Remove ${v}`} className="grid h-8 w-7 place-items-center text-faint hover:text-text"><X size={11} weight="bold" /></button>
          </span>
        ))}
        <input
          id={id}
          list={`${id}-known`}
          value={text}
          placeholder={values.length ? "" : placeholder}
          onChange={(e) => (e.target.value.includes(",") ? add(e.target.value) : setText(e.target.value))}
          onBlur={() => text && add(text)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && text.trim()) { e.preventDefault(); add(text); }
            if (e.key === "Backspace" && !text && values.length) onChange(values.slice(0, -1));
          }}
          className="min-h-8 min-w-32 flex-1 bg-transparent px-1.5 outline-none placeholder:text-faint"
        />
        <datalist id={`${id}-known`}>{suggestions.map((s) => <option key={s} value={s} />)}</datalist>
      </div>
      {hint && <p className="label mt-1.5">{hint}</p>}
    </div>
  );
}
