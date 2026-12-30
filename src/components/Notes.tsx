import { Fragment, type ReactNode } from "react";

/**
 * Reading notes, from the small part of Markdown they are kept in: `###`
 * headings, `-` lists nested by two spaces, `>` quotes, **bold** and `code`.
 * Everything is rendered as React text, so nothing in a note can be markup.
 */
export function Notes({ text }: { text: string }) {
  return (
    <div className="words max-w-[62ch] text-[1.125rem] text-dim">
      {text.split("\n").map((line, i) => {
        if (!line.trim()) return null;
        if (line.startsWith("### ")) {
          return (
            <h3 key={i} className="title-section mb-3 mt-10 text-text first:mt-0">
              {inline(line.slice(4))}
            </h3>
          );
        }
        if (line.startsWith("> ")) {
          return (
            <blockquote key={i} className="my-5 pl-5 italic text-text shadow-[inset_2px_0_0_var(--accent)]">
              {inline(line.slice(2))}
            </blockquote>
          );
        }
        const item = /^( *)- (.*)$/.exec(line);
        if (item) {
          return (
            <div key={i} className="mt-1.5 flex gap-3" style={{ paddingLeft: `${item[1].length * 0.75}rem` }}>
              <span aria-hidden className="text-faint">–</span>
              <span className="min-w-0">{inline(item[2])}</span>
            </div>
          );
        }
        return <p key={i} className="mt-3 first:mt-0">{inline(line)}</p>;
      })}
    </div>
  );
}

function inline(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/).map((part, i) => {
    if (part.startsWith("**")) return <strong key={i} className="font-medium text-text">{part.slice(2, -2)}</strong>;
    if (part.startsWith("`")) return <code key={i} className="font-mono text-[0.85em] text-text">{part.slice(1, -1)}</code>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}
