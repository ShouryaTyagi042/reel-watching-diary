import { Fragment, type ReactNode } from "react";

/**
 * Reading notes, from the small part of Markdown they are kept in: `###`
 * headings, `-` lists nested by two spaces, `>` quotes, **bold** and `code`.
 * Everything is rendered as React text, so nothing in a note can be markup.
 */
export function BookNotes({ text }: { text: string }) {
  return (
    <div className="max-w-2xl text-[15px] leading-relaxed text-dim">
      {text.split("\n").map((line, i) => {
        if (!line.trim()) return null;
        if (line.startsWith("### ")) {
          return (
            <h3 key={i} className="display mt-10 mb-3 text-[20px] text-text first:mt-0">
              {inline(line.slice(4))}
            </h3>
          );
        }
        if (line.startsWith("> ")) {
          return (
            <blockquote key={i} className="my-4 border-l-2 border-accent pl-4 text-text">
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
        return <p key={i} className="mt-3">{inline(line)}</p>;
      })}
    </div>
  );
}

function inline(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/).map((part, i) => {
    if (part.startsWith("**")) return <strong key={i} className="font-medium text-text">{part.slice(2, -2)}</strong>;
    if (part.startsWith("`")) return <code key={i} className="data text-[13px] text-text">{part.slice(1, -1)}</code>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}
