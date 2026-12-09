"use client";

import { useRef, useState } from "react";
import { MotionConfig, motion, useInView } from "motion/react";
import { scaleLinear, scaleLog } from "d3-scale";
import { R, one, pm1, runs, words } from "@/lib/data";
import { ErrorBars, Marker, Point, Tooltip, useWidth, type Tip } from "./chart";

const { f1, groups } = R;
const EASE = [0.22, 1, 0.36, 1] as const;
export const COLAB = ["30f_s1", "30f_s2"];
export const LAP = "30f_s1lap";
export const where = (t: string) => (t === LAP ? "Same random start as a Colab training, rerun on the laptop" : `Training on ${COLAB.includes(t) ? "Google Colab" : "the laptop"}`);

export const RATIOS = [
  ["R50", "Background rejection"],
  ["total", "Total uncertainty"],
  ["model", "Modelling uncertainty"],
  ["cluster", "Calorimeter energy"],
  ["sig_model", "Signal modelling"],
  ["bkg_had", "Background hadronisation"],
  ["scale", "Extra radiation"],
] as const;

// A bracket under the dots, centred on the average, that opens out once the chart is in view.
function Span({ x0, x1, y, show, delay, label }: { x0: number; x1: number; y: number; show: boolean; delay: number; label: [string, string] }) {
  return (
    <g aria-hidden="true">
      <motion.path
        initial={false} animate={{ scaleX: show ? 1 : 0 }} transition={{ duration: 0.9, ease: EASE, delay }}
        style={{ originX: 0.5 }} d={`M${x0},${y - 5}v5H${x1}v-5`} fill="none" stroke="var(--fg)" strokeOpacity={0.6} strokeWidth={1.2}
      />
      <motion.text initial={false} animate={{ opacity: show ? 1 : 0 }} transition={{ duration: 0.6, delay: delay + 0.5 }} x={(x0 + x1) / 2} y={y + 20} textAnchor="middle" fontSize={12}>
        <tspan className="font-mono" fill="var(--fg)">{label[0]}</tspan>
        <tspan x={(x0 + x1) / 2} dy="1.3em" fill="var(--muted)">{label[1]}</tspan>
      </motion.text>
    </g>
  );
}

// The five trainings of one set-up: each dot's own error is tiny next to how far apart they land.
export function RetrainChart() {
  const [tip, setTip] = useState<Tip>(null);
  const [ref, width] = useWidth(640);
  const box = useRef<SVGSVGElement>(null);
  const seen = useInView(box, { once: true, amount: 0.5 });
  const narrow = width < 520;
  const height = 316;
  const x = scaleLinear().domain([74, 96]).range([16, width - 16]);
  const row = 116;
  const mean = f1.R50.mean.v;
  const lap = { x: x(runs[LAP].r50.v), y: 44 };
  const twin = x(runs["30f_s1"].r50.v);
  const show = (t: string, x0: number, y0: number) => (on: boolean) =>
    setTip(on ? { x: x0, y: y0, title: where(t), lines: [`Background rejection ${pm1(runs[t].r50, runs[t].r50_boot)}`] } : null);

  return (
    <MotionConfig reducedMotion="user">
      <figure>
        <div ref={ref} className="relative">
          <svg ref={box} width={width} height={height} role="img" aria-label={`Chart: background rejection of ${words(groups.all_3M.runs.length)} repeat trainings and one rerun`} className="block overflow-visible">
            <g className="font-mono" fontSize={10.5} fill="var(--faint)">
              {[75, 80, 85, 90, 95].map((t) => (
                <g key={t}>
                  <line x1={x(t)} x2={x(t)} y1={16} y2={height - 44} stroke="var(--line)" />
                  <text x={x(t)} y={height - 24} textAnchor="middle" data-nocheck="">{t}</text>
                </g>
              ))}
            </g>
            <text x={width - 16} y={height - 4} textAnchor="end" fontSize={12} fill="var(--muted)">Background rejection →</text>

            <Span x0={x(mean - f1.R50.sd.v)} x1={x(mean + f1.R50.sd.v)} y={row + 46} show={seen} delay={0.5} label={[`± ${one(f1.R50.sd).d}`, "spread across the trainings"]} />
            <Span x0={x(mean - f1.R50.boot.v)} x1={x(mean + f1.R50.boot.v)} y={row + 110} show={seen} delay={1.1} label={[`± ${one(f1.R50.boot).d}`, "measurement error of one training"]} />

            <motion.g initial={false} animate={{ opacity: seen ? 1 : 0 }} transition={{ duration: 0.7, delay: 1.7 }}>
              <path d={`M${lap.x},${lap.y}L${twin},${row}`} stroke="var(--fg)" strokeOpacity={0.5} strokeDasharray="2 3" />
              <text x={lap.x - 22} y={lap.y - 4} textAnchor="end" fontSize={12} fill="var(--muted)" aria-hidden="true">
                <tspan>Same random start,</tspan>
                <tspan x={lap.x - 22} dy="1.25em">rerun on a laptop</tspan>
              </text>
              <text x={twin + 9} y={row - 12} fontSize={12} fill="var(--muted)" aria-hidden="true">{narrow ? "Colab" : "Colab original"}</text>
              <ErrorBars x={lap.x} y={lap.y} dx={x(runs[LAP].r50.v + runs[LAP].r50_boot.v) - lap.x} color="var(--all)" />
              <Point x={lap.x} y={lap.y} label={`${where(LAP)}. Background rejection ${pm1(runs[LAP].r50, runs[LAP].r50_boot)}`} onShow={show(LAP, lap.x, lap.y)}>
                <Marker shape="circle" style="hollow" color="var(--all)" />
              </Point>
            </motion.g>

            {groups.all_3M.runs.map((t, i) => {
              const cx = x(runs[t].r50.v);
              return (
                <motion.g key={t} initial={false} animate={{ opacity: seen ? 1 : 0 }} transition={{ duration: 0.5, delay: 0.08 * i }}>
                  <ErrorBars x={cx} y={row} dx={x(runs[t].r50.v + runs[t].r50_boot.v) - cx} color="var(--all)" />
                  <Point x={cx} y={row} label={`${where(t)}. Background rejection ${pm1(runs[t].r50, runs[t].r50_boot)}`} onShow={show(t, cx, row)}>
                    <Marker shape="circle" color="var(--all)" r={6} />
                  </Point>
                </motion.g>
              );
            })}
          </svg>
          <Tooltip tip={tip} width={width} />
        </div>
        <figcaption className="mt-3 text-xs leading-relaxed text-faint">
          Filled dots: {words(groups.all_3M.runs.length)} trainings of the same network on the same jets, from different random starts. Whiskers: each
          training&rsquo;s own measurement error, one standard deviation from resampling the jets.
        </figcaption>
      </figure>
    </MotionConfig>
  );
}

// Spread across repeat trainings over one training's measurement error, for several numbers.
export function SpreadRatios() {
  const [tip, setTip] = useState<Tip>(null);
  const [ref, width] = useWidth(640);
  const narrow = width < 520;
  const label = narrow ? 0 : 200;
  const step = narrow ? 46 : 36;
  const top = narrow ? 30 : 16;
  const height = top + RATIOS.length * step + 30;
  const x = scaleLog().domain([0.2, 12]).range([label + 12, width - 40]);

  return (
    <figure>
      <p className="mb-3 text-sm text-muted">Spread across trainings ÷ measurement error of one training</p>
      <div ref={ref} className="relative">
        <svg width={width} height={height} role="img" aria-label="Chart: for each number, how much retraining moves it compared with its measurement error" className="block overflow-visible">
          <g className="font-mono" fontSize={10.5} fill="var(--faint)">
            {[0.25, 0.5, 1, 2, 4, 8].map((t) => (
              <g key={t}>
                <line x1={x(t)} x2={x(t)} y1={top - 12} y2={height - 26} stroke={t === 1 ? "var(--line-strong)" : "var(--line)"} strokeDasharray={t === 1 ? "3 3" : undefined} />
                <text x={x(t)} y={height - 8} textAnchor="middle" data-nocheck="">{t}</text>
              </g>
            ))}
          </g>
          {RATIOS.map(([k, name], i) => {
            const f = f1[k];
            const cy = top + i * step + (narrow ? 12 : 8);
            const over = f.ratio.v > 1;
            const lines = [`Spread ${one(f.sd).d}, measurement error ${one(f.boot).d}`, `Ratio ${one(f.ratio).d}`];
            return (
              <g key={k}>
                <text x={narrow ? x(0.2) : label} y={narrow ? cy - 14 : cy} dy="0.32em" textAnchor={narrow ? "start" : "end"} fontSize={13} fill="var(--fg)">{name}</text>
                <line x1={x(1)} x2={x(f.ratio.v)} y1={cy} y2={cy} stroke="var(--all)" strokeWidth={2} strokeOpacity={over ? 0.5 : 0.25} />
                <Point x={x(f.ratio.v)} y={cy} label={`${name}: ${lines.join(". ")}`} onShow={(on) => setTip(on ? { x: x(f.ratio.v), y: cy, title: name, lines } : null)}>
                  <Marker shape="circle" style={over ? "filled" : "hollow"} color="var(--all)" />
                </Point>
                <text x={x(f.ratio.v) + (over ? 12 : -12)} y={cy} dy="0.32em" textAnchor={over ? "start" : "end"} fontSize={11.5} className="font-mono" fill="var(--muted)" aria-hidden="true">{one(f.ratio).d}</text>
              </g>
            );
          })}
        </svg>
        <Tooltip tip={tip} width={width} />
      </div>
      <figcaption className="mt-3 text-xs leading-relaxed text-faint">
        Right of the dashed line, retraining moves a number more than its measurement error does. Filled dots are right of it.
      </figcaption>
    </figure>
  );
}
