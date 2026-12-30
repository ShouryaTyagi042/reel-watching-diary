/**
 * Every text colour must be readable on every surface it is used on, in both
 * themes. Reads the tokens out of globals.css, so changing one is what tests it.
 *
 *   npx tsx scripts/check-contrast.ts
 */
import fs from "node:fs";
import path from "node:path";

const css = fs.readFileSync(path.join(process.cwd(), "src", "app", "globals.css"), "utf8");
const block = (selector: string) => {
  const from = css.indexOf(`${selector} {`);
  return Object.fromEntries([...css.slice(from, css.indexOf("}", from)).matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
};
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

let failures = 0;
const dark = block(":root");
for (const [theme, t] of [["dark", dark], ["light", { ...dark, ...block(':root[data-theme="light"]') }]] as const) {
  console.log(`\nContrast, ${theme}`);
  const pairs = [
    ...["text", "dim", "faint", "accent", "danger"].flatMap((fg) => ["bg", "surface", "surface-2"].map((bg) => [fg, bg])),
    ["on-accent", "accent"], ["text", "accent-quiet"],
  ];
  for (const [fg, bg] of pairs) {
    const r = ratio(t[fg], t[bg]);
    const ok = r >= 4.5;
    if (!ok) failures++;
    console.log(`  ${ok ? "ok  " : "FAIL"} ${fg} on ${bg}  ${r.toFixed(2)}`);
  }
}
if (failures) { console.log(`\n${failures} failed\n`); process.exit(1); }
console.log("\nEvery text colour clears 4.5 to 1.\n");
