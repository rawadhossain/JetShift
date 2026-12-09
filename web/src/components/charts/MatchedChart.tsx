"use client";

import { useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { scaleLinear } from "d3-scale";
import { R, abs, one, pm1, runs, words, type Leaf } from "@/lib/data";
import { ErrorBars, LegendItem, Marker, Point, Tooltip, useWidth, type Shape, type Style, type Tip } from "./chart";

const { f2, groups, setup } = R;
const MOVE = { duration: 0.9, ease: [0.22, 1, 0.36, 1] as const };

export const SETS = [
  { name: `Hardest ${setup.hardest.d} particles, ${setup.sizes[2].d} million jets`, short: `Hardest ${setup.hardest.d} · ${setup.sizes[2].d}M jets`, shape: "diamond" as Shape, color: "var(--c20)", hint: "30f_c20_s0", g: groups.c20_deciding, x: f2.r50.c20 },
  { name: `All particles, ${setup.sizes[1].d} million jets`, short: `All particles · ${setup.sizes[1].d}M jets`, shape: "circle" as Shape, color: "var(--all)", hint: "10f_s0", g: groups.all_1M_deciding, x: f2.r50.all },
];

export const CAPTION =
  "Large ringed markers: group averages. Small markers: single trainings. Hollow: the two trainings that gave us the idea, left out of the test. Bars: one standard deviation.";

type P = { key: string; x: Leaf; y: Leaf; dx: Leaf; dy: Leaf; title: string; shape: Shape; style: Style; color: string; hint?: boolean };

export const POINTS: P[] = SETS.flatMap((s) => [
  ...[s.hint, ...s.g.runs].map((t) => ({
    key: t, x: runs[t].r50, y: runs[t].model, dx: runs[t].r50_boot, dy: runs[t].model_boot, shape: s.shape, color: s.color,
    style: (t === s.hint ? "hollow" : "filled") as Style, hint: t === s.hint,
    title: t === s.hint ? `${s.name}: the training that gave us the idea (not in the test)` : `${s.name}: one training in the test`,
  })),
  { key: `${s.hint}-mean`, x: s.x, dx: s.g.r50_err, y: s.g.model, dy: s.g.model_err, shape: s.shape, color: s.color, style: "ringed" as Style, title: `${s.name}: average of the ${words(s.g.runs.length)} trainings in the test` },
]);

// A bracket with its label: vertical when x is given, horizontal when y is given.
function Bracket({ d, label, x, y, anchor = "start", show, inline }: { d: string; label: string[]; x: number; y: number; anchor?: "start" | "end" | "middle"; show: boolean; inline?: boolean }) {
  return (
    <motion.g initial={false} animate={{ opacity: show ? 1 : 0 }} transition={MOVE} aria-hidden="true">
      <path d={d} fill="none" stroke="var(--fg)" strokeOpacity={0.6} strokeWidth={1.2} />
      <text x={x} y={y} textAnchor={anchor} fontSize={12} fill="var(--fg)">
        {label.map((l, i) => (
          <tspan key={l} x={inline && i ? undefined : x} dx={inline && i ? 6 : 0} dy={i && !inline ? "1.25em" : 0} className={i ? "fill-muted" : "font-mono"}>{l}</tspan>
        ))}
      </text>
    </motion.g>
  );
}

// The matched-accuracy chart in three steps: 0 accuracy only, 1 modelling uncertainty, 2 after the adjustment.
export function MatchedChart({ step }: { step: 0 | 1 | 2 }) {
  const [tip, setTip] = useState<Tip>(null);
  const [ref, width] = useWidth(640);
  const narrow = width < 520;
  const height = narrow ? 290 : 500;
  // on a phone the right margin is kept free for the bracket labels
  const m = { l: narrow ? 30 : 40, r: narrow ? 76 : 24, t: 30, b: 44 };
  const x = scaleLinear().domain([64, 77]).range([m.l, width - m.r]);
  const y = scaleLinear().domain([17, 28]).range([height - m.b, m.t]);
  const strip = y(22.5);

  const [c20, all] = SETS.map((s) => ({ x: x(s.x.v), y: y(s.g.model.v) }));
  // where the all-particles group lands when moved along its data path to the hardest-20 accuracy;
  // its height comes straight from the adjusted result, so the drawing matches the number
  const ghost = { x: c20.x, y: y(groups.c20_deciding.model.v - f2.adjusted.v) };
  const slope = (ghost.y - all.y) / Math.log(SETS[0].x.v / SETS[1].x.v);
  const pathY = (r: number) => all.y + slope * Math.log(r / SETS[1].x.v);
  const describe = (p: P) => [`Background rejection ${pm1(p.x, p.dx)}`, `Modelling uncertainty ${pm1(p.y, p.dy)}%`];
  const right = Math.max(c20.x, all.x) + (narrow ? 16 : 34);

  // reduced motion: steps still change, but jump instead of glide (decided in the browser, so the
  // server markup never depends on it)
  return (
    <MotionConfig reducedMotion="user">
      <figure>
        <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted sm:mb-4 sm:gap-x-6 sm:text-sm">
          {SETS.map((s) => <LegendItem key={s.hint} shape={s.shape} color={s.color}>{s.short}</LegendItem>)}
        </ul>
        <div ref={ref} className="relative">
        <svg width={width} height={height} role="img" aria-label="Chart: the two set-ups matched in accuracy and their modelling uncertainty" className="block overflow-visible">
          <g className="font-mono" fontSize={10.5} fill="var(--faint)">
            {[18, 20, 22, 24, 26, 28].map((t) => (
              <motion.g key={t} initial={false} animate={{ opacity: step ? 1 : 0 }} transition={MOVE}>
                <line x1={m.l} x2={width - m.r} y1={y(t)} y2={y(t)} stroke="var(--line)" />
                <text x={m.l - 10} y={y(t)} dy="0.32em" textAnchor="end" data-nocheck="">{t}</text>
              </motion.g>
            ))}
            {[65, 70, 75].map((t) => (
              <text key={t} x={x(t)} y={height - m.b + 20} textAnchor="middle" data-nocheck="">{t}</text>
            ))}
          </g>
          <line x1={m.l} x2={width - m.r} y1={height - m.b} y2={height - m.b} stroke="var(--line-strong)" />
          <text x={width - m.r} y={height - 4} textAnchor="end" fontSize={12} fill="var(--muted)">Background rejection →</text>
          <motion.text initial={false} animate={{ opacity: step ? 1 : 0 }} transition={MOVE} x={m.l - 10} y={m.t - 16} fontSize={12} fill="var(--muted)">
            Modelling uncertainty (%) ↑
          </motion.text>

          <motion.path
            initial={false}
            animate={{ opacity: step === 2 ? 0.55 : 0, pathLength: step === 2 ? 1 : 0 }}
            transition={MOVE}
            d={`M${x(64)},${pathY(64)}L${x(77)},${pathY(77)}`}
            stroke="var(--all)" strokeWidth={1.25} fill="none"
          />
          <motion.g initial={false} animate={{ opacity: step === 2 ? 1 : 0 }} transition={MOVE} aria-hidden="true">
            <circle cx={ghost.x} cy={ghost.y} r={8} fill="none" stroke="var(--all)" strokeWidth={1.5} strokeDasharray="2.5 2.5" />
          </motion.g>

          <Bracket
            show={step === 0}
            d={`M${c20.x},${strip - 44}v-6H${all.x}v6`}
            x={(c20.x + all.x) / 2} y={strip - 76} anchor="middle"
            label={[pm1(f2.r50.diff, f2.r50.err), "matched under the rule"]}
          />
          <Bracket
            show={step === 1}
            d={`M${right - 6},${c20.y}h6V${all.y}h-6`}
            x={right + 8} y={(c20.y + all.y) / 2 - 6}
            label={[`${abs(one(f2.model.diff))} ± ${one(f2.model.err).d}`, "points lower"]}
          />
          <Bracket
            show={step === 2}
            d={`M${c20.x - 22},${c20.y}h-6V${ghost.y}h6`}
            // a phone has no room left of the bracket, so the label sits in the empty top-left corner
            x={narrow ? m.l + 6 : c20.x - 34} y={narrow ? ghost.y - 44 : ghost.y - 12} anchor={narrow ? "start" : "end"} inline={!narrow}
            label={[abs(one(f2.adjusted)), "still lower"]}
          />

          {POINTS.map((p) => {
            const py = y(p.y.v);
            const shown = step === 0 ? strip : py;
            const fade = p.hint ? (step ? 0.55 : 0) : p.style === "ringed" ? 1 : step ? 0.85 : 0.7;
            return (
              <motion.g key={p.key} initial={false} animate={{ y: shown - py, opacity: fade }} transition={MOVE}>
                <ErrorBars x={x(p.x.v)} y={py} dx={x(p.x.v + p.dx.v) - x(p.x.v)} color={p.color} />
                <motion.g initial={false} animate={{ opacity: step ? 1 : 0 }} transition={MOVE}>
                  <ErrorBars x={x(p.x.v)} y={py} dy={y(p.y.v - p.dy.v) - py} color={p.color} />
                </motion.g>
                <Point
                  x={x(p.x.v)} y={py} label={`${p.title}. ${describe(p).join(". ")}`}
                  onShow={(on) => setTip(on ? { x: x(p.x.v), y: shown, title: p.title, lines: step ? describe(p) : describe(p).slice(0, 1) } : null)}
                >
                  <Marker shape={p.shape} style={p.style} color={p.color} r={p.style === "ringed" ? 6 : 4.5} />
                </Point>
              </motion.g>
            );
          })}

        </svg>
        <Tooltip tip={tip} width={width} />
        </div>
        {/* on a phone the caption sits under the steps instead, to keep the pinned chart short */}
        <figcaption className="mt-3 hidden text-xs leading-relaxed text-faint md:block">{CAPTION}</figcaption>
      </figure>
    </MotionConfig>
  );
}
