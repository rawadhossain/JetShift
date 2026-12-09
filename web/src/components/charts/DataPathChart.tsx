"use client";

import { useEffect, useRef, useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { scaleLinear, scaleLog } from "d3-scale";
import { R, abs, one, pm1, runs, type Leaf } from "@/lib/data";
import { ErrorBars, LegendItem, Marker, Point, Toggle, Tooltip, useWidth, type Shape, type Style, type Tip } from "./chart";

const { h0, setup } = R;
const MOVE = { duration: 0.9, ease: [0.22, 1, 0.36, 1] as const };
export type Q = "total" | "model";

export const PATH = ["3f_s0", "10f_s0", "30f_s0", "90f_s0"].map((tag, i) => ({ tag, size: `${setup.sizes[i].d}M jets`, name: `All particles, ${setup.sizes[i].d} million jets` }));
export const REDUCED = [
  { tag: "30f_noE_s0", key: "noE", name: "No energy information", shape: "up", style: "hollow", color: "var(--fg)" },
  { tag: "30f_c20_s0", key: "c20", name: `Only the ${setup.hardest.d} hardest particles`, shape: "diamond", style: "filled", color: "var(--c20)" },
  { tag: "30f_f002_s0", key: "f002", name: "No very soft particles", shape: "down", style: "hollow", color: "var(--fg)" },
] as const;
// where each ATLAS name goes so it misses our points: [dx, dy, anchor]
const ATLAS_LABEL: Record<string, [number, number, "start" | "middle"]> = { hlDNN: [0, 20, "middle"], DNN: [9, 4, "start"], ParticleNet: [0, 20, "middle"] };

export const CAPTION =
  "Blue line: one network fed more and more data. Bars: one standard deviation of a single training, from resampling the jets and from repeat trainings. ATLAS measured its taggers without pairing, so read them as context.";

type P = { key: string; x: Leaf; y: Leaf; dx?: Leaf; dy?: Leaf; title: string; shape: Shape; style: Style; color: string; show: number };

// Accuracy against uncertainty, built up in four steps: 0 the smallest set, 1 the data path,
// 2 the networks with information taken away, 3 ATLAS's published taggers.
export function DataPathChart({ step }: { step: number }) {
  const [q, setQ] = useState<Q>("total");
  const [tip, setTip] = useState<Tip>(null);
  const [ref, width] = useWidth(640);
  const narrow = width < 520;
  const height = narrow ? 250 : 460;
  const m = { l: narrow ? 30 : 40, r: narrow ? 12 : 24, t: narrow ? 24 : 30, b: 44 };
  // zoom out for ATLAS's taggers, which span a much wider range of accuracy
  const wide = step === 3 && q === "total";
  const x = scaleLog().domain(wide ? [15, 200] : [45, 110]).range([m.l, width - m.r]);
  const y = scaleLinear().domain(q === "total" ? [22, 42] : [17, 32]).range([height - m.b, m.t]);
  const xTicks = wide ? [20, 50, 100, 200] : [50, 60, 70, 80, 90, 100];
  const yTicks = q === "total" ? [25, 30, 35, 40] : [20, 25, 30];
  const yName = q === "total" ? "Total uncertainty" : "Modelling uncertainty";

  // a resize should move things at once; only steps and the toggle glide
  const lastWidth = useRef(width);
  useEffect(() => {
    lastWidth.current = width;
  });
  const move = lastWidth.current === width ? MOVE : { duration: 0 };

  const points: P[] = [
    ...PATH.map((p, i) => ({ key: p.tag, x: runs[p.tag].r50, y: runs[p.tag][q], dx: runs[p.tag].r50_bar, dy: runs[p.tag][`${q}_bar`], title: p.name, shape: "circle" as Shape, style: "filled" as Style, color: "var(--all)", show: i ? 1 : 0 })),
    ...REDUCED.map((r) => ({ key: r.tag, x: runs[r.tag].r50, y: runs[r.tag][q], dx: runs[r.tag].r50_bar, dy: runs[r.tag][`${q}_bar`], title: `${r.name}, ${setup.sizes[2].d} million jets`, shape: r.shape as Shape, style: r.style as Style, color: r.color, show: 2 })),
    ...(q === "total" ? R.atlas.map((a) => ({ key: a.name, x: a.r50, y: a.total, title: `ATLAS, published: ${a.name}`, shape: "square" as Shape, style: "filled" as Style, color: "var(--atlas)", show: 3 })) : []),
  ];
  const describe = (p: P) => [`Background rejection ${p.dx ? pm1(p.x, p.dx) : one(p.x).d}`, `${yName} ${p.dy ? pm1(p.y, p.dy) : one(p.y).d}%`];
  const at = (tag: string) => ({ x: x(runs[tag].r50.v), y: y(runs[tag][q].v) });
  const path = "M" + PATH.map((p) => `${at(p.tag).x},${at(p.tag).y}`).join("L");
  const c20 = h0.pulls[q].c20;
  const fade = (p: P) => (step < p.show ? 0 : step === 3 && p.show === 2 ? 0.35 : 1);

  return (
    <MotionConfig reducedMotion="user">
      <figure>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 sm:mb-4">
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted sm:gap-x-5 sm:text-sm">
            <LegendItem shape="circle" color="var(--all)">All particles</LegendItem>
            <LegendItem shape="diamond" color="var(--c20)">Hardest {setup.hardest.d} only</LegendItem>
            <LegendItem shape="up" style="hollow" color="var(--fg)">No energy</LegendItem>
            <LegendItem shape="down" style="hollow" color="var(--fg)">No soft particles</LegendItem>
            <LegendItem shape="square" color="var(--atlas)">ATLAS</LegendItem>
          </ul>
          <Toggle label="Which uncertainty" value={q} onChange={setQ} options={[["total", "Total"], ["model", "Modelling"]]} />
        </div>
        <div ref={ref} className="relative">
          <svg width={width} height={height} role="img" aria-label={`Chart: background rejection against ${yName.toLowerCase()} as the training data grows`} className="block overflow-visible">
            <g className="font-mono" fontSize={10.5} fill="var(--faint)">
              {[20, 25, 30, 35, 40].map((t) => (
                <motion.g key={t} initial={false} animate={{ opacity: yTicks.includes(t) ? 1 : 0, y: y(t) }} transition={move}>
                  <line x1={m.l} x2={width - m.r} stroke="var(--line)" />
                  <text x={m.l - 10} dy="0.32em" textAnchor="end" data-nocheck="">{t}</text>
                </motion.g>
              ))}
              {[20, 50, 60, 70, 80, 90, 100, 200].map((t) => (
                <motion.text key={t} initial={false} animate={{ opacity: xTicks.includes(t) ? 1 : 0, x: x(t) }} transition={move} y={height - m.b + 20} textAnchor="middle" data-nocheck="">
                  {t}
                </motion.text>
              ))}
            </g>
            <line x1={m.l} x2={width - m.r} y1={height - m.b} y2={height - m.b} stroke="var(--line-strong)" />
            <text x={width - m.r} y={height - 4} textAnchor="end" fontSize={12} fill="var(--muted)">Background rejection →</text>
            <text x={m.l - 10} y={m.t - 16} fontSize={12} fill="var(--muted)">{yName} (%) ↑</text>

            <motion.path
              initial={false}
              animate={{ d: path, pathLength: step ? 1 : 0, opacity: step ? 0.7 : 0 }}
              transition={{ ...move, pathLength: { duration: step === 1 ? 1.6 : 0.6, ease: MOVE.ease } }}
              stroke="var(--all)" strokeWidth={2} fill="none"
            />

            {/* how far each reduced network sits from the path at its own accuracy */}
            {REDUCED.map((r) => {
              const p = at(r.tag);
              const trend = y(h0.pulls[q][r.key].trend.v);
              return (
                <motion.g key={r.key} initial={false} animate={{ opacity: step === 2 ? 1 : 0 }} transition={move} aria-hidden="true">
                  <motion.path initial={false} animate={{ d: `M${p.x},${p.y}V${trend}` }} transition={move} stroke={r.color} strokeOpacity={0.7} strokeDasharray="2 3" />
                </motion.g>
              );
            })}
            <motion.g initial={false} animate={{ opacity: step === 2 ? 1 : 0, x: at("30f_c20_s0").x + 14, y: at("30f_c20_s0").y - 26 }} transition={move} aria-hidden="true">
              <text fontSize={12} fill="var(--fg)">
                <tspan className="font-mono">{`${abs(one(c20.diff))} ± ${one(c20.err).d}`}</tspan>
                <tspan x={0} dy="1.3em" className="fill-muted">below the path</tspan>
              </text>
            </motion.g>

            {PATH.map((p, i) => {
              const c = at(p.tag);
              // labels sit on a diagonal, clear of the error bars
              const below = i < 2 || (i === 2 && q === "model");
              const left = i < 2 || (i === 2 && q === "total");
              return (
                <motion.text
                  key={p.tag} initial={false}
                  animate={{ opacity: step === 3 || step < (i ? 1 : 0) ? 0 : 1, x: c.x + (left ? -9 : 9), y: c.y + (below ? 19 : -10) }}
                  transition={{ ...move, opacity: { ...move, delay: step === 1 ? 0.4 * i : 0 } }}
                  textAnchor={left ? "end" : "start"} fontSize={11.5} fill="var(--muted)" aria-hidden="true"
                >
                  {p.size}
                </motion.text>
              );
            })}
            {!narrow && R.atlas.map((a) => (
              <motion.text
                key={a.name} initial={false}
                animate={{ opacity: wide ? 1 : 0, x: x(a.r50.v) + (ATLAS_LABEL[a.name]?.[0] ?? 0), y: y(a.total.v) + (ATLAS_LABEL[a.name]?.[1] ?? -11) }}
                transition={move} textAnchor={ATLAS_LABEL[a.name]?.[2] ?? "middle"} fontSize={11} fill="var(--faint)" aria-hidden="true"
              >
                {a.name}
              </motion.text>
            ))}

            {points.map((p, i) => {
              const px = x(p.x.v);
              const py = y(p.y.v);
              return (
                <motion.g
                  key={p.key} initial={false}
                  animate={{ x: px, y: py, opacity: fade(p) }}
                  transition={{ ...move, opacity: { ...move, delay: step === 1 && p.show === 1 ? 0.4 * i : 0 } }}
                  style={{ pointerEvents: step < p.show ? "none" : "auto" }}
                >
                  <ErrorBars x={0} y={0} dx={p.dx ? x(p.x.v + p.dx.v) - px : 0} dy={p.dy ? y(p.y.v - p.dy.v) - py : 0} color={p.color} />
                  <Point x={0} y={0} label={`${p.title}. ${describe(p).join(". ")}`} onShow={(on) => setTip(on ? { x: px, y: py, title: p.title, lines: describe(p) } : null)}>
                    <Marker shape={p.shape} style={p.style} color={p.color} r={p.show === 3 ? 4.5 : 5} />
                  </Point>
                </motion.g>
              );
            })}

            {q === "model" && (
              <motion.text initial={false} animate={{ opacity: step === 3 ? 1 : 0 }} transition={move} x={width - m.r} y={m.t} textAnchor="end" fontSize={12} fill="var(--muted)">
                ATLAS published no modelling value per tagger
              </motion.text>
            )}
          </svg>
          <Tooltip tip={tip} width={width} />
        </div>
        <figcaption className="mt-3 hidden text-xs leading-relaxed text-faint md:block">{CAPTION}</figcaption>
      </figure>
    </MotionConfig>
  );
}
