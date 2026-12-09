// Every number on the site comes from here. results.json is written by scripts/export_site_data.py
// and checked by scripts/check-numbers.mjs; components show a leaf's `d`, never a typed number.
import results from "@/data/results.json";

export const R = results;
export type Leaf = { v: number; d: string; d1?: string };

// the story shows one decimal; full precision stays in the tables and on the researchers page
export const one = (x: Leaf): Leaf => ({ v: x.v, d: x.d1 ?? x.d });
export const pm = (x: Leaf, err: Leaf) => `${x.d} ± ${err.d}`;
export const pm1 = (x: Leaf, err: Leaf) => pm(one(x), one(err));
// a difference shown without its sign, when the sentence says "lower by"
export const abs = (x: Leaf) => x.d.replace("−", "");
// small counts in words ("five trainings"); the count itself comes from the data
export const words = (n: number) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen"][n] ?? String(n);

// runs looked up by tag
export const runs: Record<string, Record<string, Leaf>> = R.runs;

// what kind of result a section shows; kit.tsx renders it as a chip, the closing cards as plain text
export type Kind = "first" | "second" | "second-descriptive" | "extra";

export const KIND: Record<Kind, { label: string; locked: boolean; text: string }> = {
  first: { label: "First test · rules set in advance", locked: true, text: "The rules for this test were written down before any accuracy or uncertainty was measured." },
  second: { label: "Second test · rules set in advance", locked: true, text: "Written after the first test, but before any of its trainings ran." },
  "second-descriptive": { label: "Second test · described, not tested", locked: true, text: "Planned before its trainings ran, and reported as a description, with no pass or fail rule." },
  extra: { label: "Extra look · not planned", locked: false, text: "Not planned in advance. Useful for understanding, not for deciding anything." },
};
