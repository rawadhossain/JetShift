"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useWidth } from "@/components/charts/chart";
import { makeJet, prng, r2, useStill, type Particle } from "./jets";

export type Info = "all" | "noE" | "hard" | "soft";
export const INFO_COLOR: Record<Info, string> = { all: "var(--all)", noE: "var(--muted)", hard: "var(--c20)", soft: "var(--muted)" };

const MAX = 24;
const PERIOD = 7; // seconds for one jet to cross
const SOFT = 0.1; // below this energy share a particle counts as very soft
const size = (p: Particle) => 0.04 + 0.16 * p.e;

// Jets in a fixed order. Each one's start along the stream and across it come from low-discrepancy
// sequences, so adding jets fills the gaps instead of bunching them.
const JETS = Array.from({ length: MAX }, (_, i) => {
  const ps = makeJet(500 + i * 53, i % 3 === 0);
  const hard = ps.map((p) => p.e).sort((a, b) => b - a)[Math.round(ps.length / 4) - 1]; // the hardest quarter
  return { ps, hard, phase: (0.5 + i * 0.7548777) % 1, lane: (0.5 + i * 0.5698403) % 1 };
});

function look(p: Particle, hard: number, info: Info) {
  if (info === "hard" && p.e < hard) return { s: 0.3, o: 0 };
  if (info === "soft" && p.e < SOFT) return { s: 0.3, o: 0 };
  if (info === "noE") return { s: 0.075 / size(p), o: 1 }; // every particle the same size: no energies
  return { s: 1, o: info === "all" && p.e < SOFT ? 0.6 : 1 };
}

// The layers of the particle flow network: one small network per particle, a sum, then the decision.
const LAYERS = [[0.52, 6, 0.6], [0.6, 6, 0.6], [0.67, 1, 0], [0.74, 5, 0.4], [0.8, 5, 0.4], [0.86, 1, 0]] as const;

function wires(seed: number) {
  const rnd = prng(seed * 7919 + 1);
  const out: [number, number, number, number, number][] = [];
  LAYERS.slice(1).forEach(([, n], l) => {
    const prev = LAYERS[l][1];
    for (let a = 0; a < prev; a++) for (let b = 0; b < n; b++) if (l > 0 || a === b) out.push([l, a, l + 1, b, rnd()]);
  });
  return out;
}

export function Flow({ count, info, seed }: { count: number; info: Info; seed: number }) {
  const [ref, width] = useWidth(720);
  const box = useRef<SVGSVGElement>(null);
  const jets = useRef<(SVGGElement | null)[]>([]);
  const clock = useRef(0);
  const inView = useInView(box, { amount: 0.2 });
  const still = useStill();

  const wide = width >= 560;
  const L = wide ? width : 560; // along the stream
  const S = wide ? 340 : width; // across it
  const P = (u: number, v: number) => (wide ? [r2(u), r2(v)] : [r2(v), r2(u)]);
  const R = wide ? 28 : Math.min(22, S * 0.065);
  const end = L * 0.47;
  const node = (l: number, k: number) => {
    const [u, n, spread] = LAYERS[l];
    return P(u * L, S / 2 + (n > 1 ? (k / (n - 1) - 0.5) * spread * S : 0));
  };

  // where jet i is at a given time: it drifts in, funnels towards the inputs and fades as the network takes it
  const spot = (i: number, time: number) => {
    const { phase, lane } = JETS[i];
    const f = (phase + time / PERIOD) % 1;
    const [x, y] = P(-R + f * (end + R), (0.08 + 0.84 * lane) * S * (1 - f * f) + (0.35 + 0.3 * lane) * S * f * f);
    const s = f > 0.8 ? 1 - ((f - 0.8) / 0.2) * 0.65 : 1;
    const o = Math.min(1, f / 0.08, (1 - f) / 0.15);
    return { t: `translate(${x} ${y}) scale(${r2(s)})`, o: r2(o) };
  };

  useEffect(() => {
    const draw = () =>
      jets.current.slice(0, count).forEach((el, i) => {
        const { t, o } = spot(i, clock.current);
        el?.setAttribute("transform", t);
        el?.setAttribute("opacity", String(o));
      });
    draw();
    if (still || !inView) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      clock.current += Math.max(0, Math.min(now - last, 100)) / 1000;
      last = now;
      draw();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });

  const out = LAYERS.length - 1;
  const [ox, oy] = node(out, 0);
  const [a, b] = [P(LAYERS[out][0] * L + 10, S / 2), P(LAYERS[out][0] * L + 22, S / 2)];
  const labels = wide
    ? [["Accuracy", ox + 30, oy - 8, "start"], ["Uncertainty", ox + 30, oy + 12, "start"]]
    : [["Accuracy", ox - 48, oy + 40, "middle"], ["Uncertainty", ox + 48, oy + 40, "middle"]];

  return (
    <div ref={ref}>
      <svg ref={box} width={wide ? L : S} height={wide ? S : L} role="img" aria-label="Illustration: training jets stream into the particle flow network, which gives an accuracy and an uncertainty." className="block overflow-visible">
        {/* jets go under the network, so draw them first */}
        <AnimatePresence initial={false}>
          {JETS.slice(0, count).map((j, i) => {
            const at = spot(i, clock.current);
            return (
              <motion.g key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
                <g ref={(el) => { jets.current[i] = el; }} transform={at.t} opacity={at.o}>
                  <circle r={R} fill="var(--bg)" stroke="var(--line-strong)" />
                  {j.ps.map((p, k) => {
                    const { s, o } = look(p, j.hard, info);
                    return (
                      <circle
                        key={k} cx={r2(p.x * R * 0.85)} cy={r2(p.y * R * 0.85)} r={r2(size(p) * R)} fill={INFO_COLOR[info]}
                        style={{ opacity: o, transform: `scale(${r2(s)})`, transformBox: "fill-box", transformOrigin: "center", transition: "transform 500ms var(--ease), opacity 400ms var(--ease), fill 400ms var(--ease)" }}
                      />
                    );
                  })}
                </g>
              </motion.g>
            );
          })}
        </AnimatePresence>

        {wires(seed).map(([la, a, lb, b, w], k) => {
          const [x1, y1] = node(la, a);
          const [x2, y2] = node(lb, b);
          return (
            <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--fg)" strokeWidth={1.25}
              style={{ opacity: r2(0.07 + 0.7 * w * w), transition: `opacity 700ms var(--ease) ${k * 9}ms` }} />
          );
        })}
        {LAYERS.map(([, n], l) =>
          Array.from({ length: n }, (_, k) => {
            const [x, y] = node(l, k);
            const sum = n === 1 && l < out;
            return (
              <g key={`${l}-${k}`} transform={`translate(${x} ${y})`}>
                <circle r={sum ? 12 : l === out ? 8 : 6} fill={l === out ? "var(--fg)" : "var(--raised)"} stroke={l === 0 ? INFO_COLOR[info] : "var(--line-strong)"} strokeWidth={1.5} style={{ transition: "stroke 400ms var(--ease)" }} />
                {sum && <path d="M-5,0h10M0,-5v10" stroke="var(--fg)" strokeWidth={1.5} />}
              </g>
            );
          }),
        )}
        <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="var(--fg)" strokeOpacity={0.6} />
        {labels.map(([text, x, y, anchor]) => (
          <text key={text} x={x} y={y} dy="0.32em" textAnchor={anchor as "start" | "middle"} fontSize={13} fill="var(--fg)">{text}</text>
        ))}
      </svg>
    </div>
  );
}
