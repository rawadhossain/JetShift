// Every number on the site comes from here. results.json is written by scripts/export_site_data.py
// and checked by scripts/check-numbers.mjs; components show a leaf's `d`, never a typed number.
import results from "@/data/results.json";

export const R = results;
export type Leaf = { v: number; d: string };

export const pm = (x: Leaf, err: Leaf) => `${x.d} ± ${err.d}`;
// a difference shown without its sign, when the sentence says "lower by"
export const abs = (x: Leaf) => x.d.replace("−", "");
// small counts in words ("five trainings"); the count itself comes from the data
export const words = (n: number) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen"][n] ?? String(n);

// runs looked up by tag
export const runs: Record<string, Record<string, Leaf>> = R.runs;
