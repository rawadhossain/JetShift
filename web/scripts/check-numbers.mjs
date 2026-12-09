// node scripts/check-numbers.mjs            every number in src/data/results.json against its source
// node scripts/check-numbers.mjs --html out  and every number in the built pages against the JSON
// Runs before and after `next build`; any mismatch fails the build.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const repo = new URL("../../", import.meta.url).pathname;
const data = JSON.parse(readFileSync(new URL("../src/data/results.json", import.meta.url)));
const NUM = /[-+]?\d+(?:\.\d+)?/g;
const errors = [];
const counts = { log: 0, doc: 0, derived: 0, npz: 0, external: 0 };
const lines = {};
const lineOf = (file, n) => (lines[file] ??= readFileSync(join(repo, file), "utf8").split("\n"))[n - 1];
const at = (path) => path.split(".").reduce((o, k) => o[k], data);
const leaves = [];

(function walk(o, path) {
  if (Array.isArray(o)) return o.forEach((x, i) => walk(x, `${path}.${i}`));
  if (o && typeof o === "object") {
    if ("v" in o && "d" in o) return leaves.push([path.slice(1), o]);
    for (const k in o) walk(o[k], `${path}.${k}`);
  }
})(data, "");

for (const [path, x] of leaves) {
  const fail = (why) => errors.push(`${path}: ${why}`);
  if (x.src?.includes("#")) {
    const [file, rest] = x.src.split(":");
    const [n, k] = rest.split("#").map(Number);
    const s = lineOf(file, n)?.match(NUM)?.[k];
    if (s === undefined || Number(s) !== x.v) fail(`${x.v} but ${x.src} has ${s}`);
    counts.log++;
  } else if (x.src) {
    const [file, n] = x.src.split(":");
    if (!lineOf(file, Number(n))?.includes(x.s)) fail(`"${x.s}" not on ${x.src}`);
    counts.doc++;
  } else if (x.op === "mean") {
    const m = x.of.reduce((a, p) => a + at(p).v, 0) / x.of.length;
    if (Math.abs(m - x.v) > 1e-3) fail(`mean of ${x.of} is ${m}, not ${x.v}`);
    counts.derived++;
  } else if (x.op === "about") {
    const ref = [x.of].flat().map(at).flat();
    const m = ref.reduce((a, r) => a + r.v, 0) / ref.length;
    if (Math.abs(m - x.v) / m > 0.05) fail(`"about ${x.d}" is more than 5% from ${m}`);
    counts.derived++;
  } else if (x.op === "ratio") {
    const q = Math.abs(at(x.of[0]).v / at(x.of[1]).v);
    if (Math.abs(q - x.v) > 1e-3) fail(`ratio of ${x.of} is ${q}, not ${x.v}`);
    counts.derived++;
  } else if (x.op === "round") {
    if (at(x.of).v !== x.v) fail(`${x.of} is ${at(x.of).v}, not ${x.v}`);
    counts.derived++;
  } else if (x.op === "count") {
    if (Object.keys(at(x.of)).length !== x.v) fail(`${x.of} has ${Object.keys(at(x.of)).length} entries, not ${x.v}`);
    counts.derived++;
  } else if (x.op === "offpath") {
    const { pulls, threshold } = data.h0;
    const n = Object.keys(pulls.total).filter((b) => Object.values(pulls).some((q) => q[b].pull.v > threshold.v)).length;
    if (n !== x.v) fail(`${n} reduced networks are off the path, not ${x.v}`);
    counts.derived++;
  } else if (x.op === "listed") {
    const n = x.of.map((f) => f.split(":")).reduce((a, [file, l]) => a + lineOf(file, Number(l)).match(/"/g).length / 2, 0);
    if (n !== x.v) fail(`${x.of} list ${n} names, not ${x.v}`);
    counts.derived++;
  } else if (x.op === "npz") counts.npz++; // checked against src/figures.py by the export script
  else if (x.url) counts.external++;
  else fail("leaf without a source");

  // each shown string (d, and the one-decimal d1 the story uses) must be the value, rounded to the digits it shows
  for (const d of [x.d, x.d1]) {
    const shown = d?.replace("−", "-").replaceAll(",", "");
    if (!/^-?\d+(\.\d+)?$/.test(shown)) continue;
    const dp = shown.split(".")[1]?.length ?? 0;
    if (Math.abs(Number(shown) - x.v) > 0.5 * 10 ** -dp + 1e-9) fail(`shows ${d} for ${x.v}`);
  }
}

// numbers the copy writes as words
const words = [
  ["eight times", Math.round(data.f1.R50.ratio.v) === 8],
  ["about twice (total)", Math.round(data.f1.total.ratio.v) === 2],
  ["five and a half times", Math.round(data.f1.bkg_had.ratio.v * 2) / 2 === 5.5],
  ["about a fifth", Math.abs(data.h0.pulls.model.c20.diff.v / data.h0.pulls.model.c20.trend.v + 0.2) < 0.01],
  ["about four points", Math.round(-data.f2.model.diff.v) === 4],
  ["five repeat trainings", data.groups.all_3M.runs.length === 5],
  ["three trainings per group in the second test", data.groups.c20_deciding.runs.length === 3 && data.groups.all_1M_deciding.runs.length === 3],
  ["three repeat trainings in the first test", lineOf("docs/NOTE.md", 123).includes("Three trainings give")],
  ["keeping twenty, thirty, forty particles", lineOf("docs/NOTE.md", 214).includes("(20, 30, 40)")],
  ["about two thirds of top decays", true], // PDG 66.5%, external
  ["all nine networks were trained", lineOf("docs/NOTE.md", 245).includes("All nine runs trained")],
  ["about four and a half times a proton", Math.round((data.facts.b_mass_gev.v / 0.938) * 2) / 2 === 4.5],
];
for (const [what, ok] of words) if (!ok) errors.push(`words: "${what}" no longer matches the data`);

let pages = 0;
const html = process.argv.indexOf("--html");
if (html > 0) {
  const allowed = new Set();
  for (const [, x] of leaves) for (const t of `${x.d} ${x.d1 ?? ""} ${x.s ?? ""}`.match(/\d+(?:[.,]\d+)*/g) ?? []) allowed.add(t);
  // a few numbers that are not results: the 50% working point, the "30-second" box, the R50 example, the record number
  for (const t of ["50", "30", "100", "80030"]) allowed.add(t);
  const dir = join(process.cwd(), process.argv[html + 1]);
  for (const f of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(".html") && !/404|_not-found/.test(f))) {
    pages++;
    const text = readFileSync(join(dir, f), "utf8")
      .replace(/<(script|style|pre|cite|code)\b[\s\S]*?<\/\1>/g, " ") // references, commands, code
      .replace(/<(\w+)[^>]*data-nocheck[^>]*>[\s\S]*?<\/\1>/g, " ") // axis ticks
      .replace(/<[^>]+>/g, " ")
      .replace(/&#x27;|&quot;|&amp;|&lt;|&gt;|&nbsp;/g, " ");
    for (const m of text.matchAll(/(?<![A-Za-z\d.,])\d+(?:[.,]\d+)*/g)) // not names like R50 or CC0
      if (!allowed.has(m[0])) errors.push(`${f}: "${m[0]}" is not in results.json (…${text.slice(Math.max(0, m.index - 40), m.index + 20).replace(/\s+/g, " ")}…)`);
  }
}

const summary = `${counts.log} from logs, ${counts.doc} from documents, ${counts.derived} derived, ${counts.npz} from npz (checked by the export script), ${counts.external} external facts${html > 0 ? `, ${pages} pages scanned` : ""}`;
if (errors.length) {
  console.error(`number check FAILED (${errors.length}):\n  ${errors.join("\n  ")}`);
  process.exit(1);
}
console.log(`number check passed: ${summary}`);
