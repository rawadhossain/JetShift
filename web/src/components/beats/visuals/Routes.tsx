"use client";

import { useRef } from "react";
import { MotionConfig, motion, useInView } from "motion/react";
import { useWidth } from "@/components/charts/chart";
import { r2 } from "./jets";

const EASE = [0.22, 1, 0.36, 1] as const;
const DRAW = 1.5;

// a point on a cubic Bézier curve
const bez = (p: number[][], t: number) =>
  [0, 1].map((k) => (1 - t) ** 3 * p[0][k] + 3 * (1 - t) ** 2 * t * p[1][k] + 3 * (1 - t) * t ** 2 * p[2][k] + t ** 3 * p[3][k]);

// Two routes from the same start to the same accuracy. Along the data route the dots crowd
// together (more jets); along the other they thin out and grow (fewer, harder particles, though that
// set-up also trained on more jets than the one it was matched with).
export function Routes() {
  const [ref, width] = useWidth(720);
  const box = useRef<SVGSVGElement>(null);
  const seen = useInView(box, { once: true, amount: 0.5 });
  const narrow = width < 520;
  const h = narrow ? 300 : 380;
  const bands = narrow ? [18, 30, 42] : [26, 44, 62];
  const m = { l: 10, r: bands[2] + (narrow ? 26 : 40), t: 36, b: 40 };
  const T = width - m.r;
  const mid = (h - m.b + m.t) / 2;
  const S = [m.l + 8, mid];
  const D = T - S[0];

  const routes = [
    { color: "var(--all)", y: mid - h * 0.21, label: ["More training data"], dots: Array.from({ length: 16 }, (_, k) => [Math.sqrt((k + 1) / 17), 2]) },
    { color: "var(--c20)", y: mid + h * 0.21, label: ["Fewer particles, more data"], dots: Array.from({ length: 7 }, (_, k) => [((k + 1) / 8) ** 1.5, 1.6 + k * 0.45]) },
  ].map((r) => ({ ...r, p: [S, [S[0] + D * 0.38, S[1]], [S[0] + D * 0.5, r.y], [T, r.y]] }));

  return (
    <MotionConfig reducedMotion="user">
      <figure>
        <div ref={ref}>
          <svg
            ref={box}
            width={width}
            height={h}
            role="img"
            aria-label="Illustration: two routes arrive at the same accuracy, one through more training data, the other through fewer particles per jet with more data. Each ends in an uncertainty band whose width is the open question."
            className="block overflow-visible"
          >
            <line x1={m.l} x2={width - 6} y1={h - m.b} y2={h - m.b} stroke="var(--line-strong)" />
            <path d={`M${width - 12},${h - m.b - 4}l6,4l-6,4`} fill="none" stroke="var(--muted)" strokeWidth={1.2} />
            <text x={width - 6} y={h - m.b + 22} textAnchor="end" fontSize={12} fill="var(--muted)">Accuracy</text>

            <line x1={T} x2={T} y1={m.t} y2={h - m.b} stroke="var(--fg)" strokeOpacity={0.45} strokeDasharray="3 4" />
            <text x={T} y={m.t - 12} textAnchor="middle" fontSize={12} fill="var(--fg)">Same accuracy</text>

            {routes.map((r, i) => {
              // on a phone the labels sit at the left, clear of the crowded route ends
              const lp = narrow ? [m.l, r.y] : bez(r.p, 0.62);
              const up = i === 0;
              return (
                <g key={r.color}>
                  <motion.path
                    d={`M${r2(S[0])},${r2(S[1])}C${r.p.slice(1).map((q) => q.map(r2).join(",")).join(" ")}`}
                    fill="none"
                    stroke={r.color}
                    strokeOpacity={0.55}
                    strokeWidth={1.5}
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: seen ? 1 : 0 }}
                    transition={{ duration: DRAW, ease: EASE, delay: i * 0.15 }}
                  />
                  {r.dots.map(([t, rad]) => {
                    const [x, y] = bez(r.p, t);
                    return (
                      <motion.circle
                        key={t}
                        cx={r2(x)}
                        cy={r2(y)}
                        r={rad}
                        fill={r.color}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: seen ? 1 : 0 }}
                        transition={{ duration: 0.3, delay: i * 0.15 + t * DRAW * 0.8 }}
                      />
                    );
                  })}
                  <motion.text
                    x={r2(lp[0])}
                    y={r2(lp[1] + (up ? -16 : 24))}
                    textAnchor={narrow ? "start" : "middle"}
                    fontSize={narrow ? 12 : 13}
                    fill="var(--fg)"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: seen ? 1 : 0 }}
                    transition={{ duration: 0.6, delay: 0.5 + i * 0.15 }}
                  >
                    {r.label.map((l, k) => (
                      <tspan key={l} x={r2(lp[0])} dy={k ? "1.3em" : up && r.label.length > 1 ? "-1.3em" : 0} fill={k ? "var(--muted)" : undefined}>{l}</tspan>
                    ))}
                  </motion.text>

                  {bands.map((w, k) => (
                    <motion.rect
                      key={w}
                      x={r2(T - w)}
                      y={r2(r.y - 8)}
                      width={2 * w}
                      height={16}
                      rx={8}
                      fill={r.color}
                      fillOpacity={[0.32, 0.17, 0.08][k]}
                      style={{ transformBox: "fill-box", transformOrigin: "center" }}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: seen ? 1 : 0 }}
                      transition={{ duration: 0.9, ease: EASE, delay: DRAW + 0.1 + k * 0.12 }}
                    />
                  ))}
                  <motion.circle
                    cx={r2(T)} cy={r2(r.y)} r={6} fill={r.color} stroke="var(--bg)" strokeWidth={2}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: seen ? 1 : 0 }}
                    transition={{ duration: 0.3, delay: DRAW * 0.85 + i * 0.15 }}
                  />
                  {up && (
                    <motion.text
                      x={r2(T)} y={r2(r.y - 20)} textAnchor="middle" fontSize={12} fill="var(--muted)"
                      initial={{ opacity: 0 }} animate={{ opacity: seen ? 1 : 0 }} transition={{ duration: 0.6, delay: DRAW + 0.6 }}
                    >
                      Uncertainty
                    </motion.text>
                  )}
                  <motion.text
                    x={r2(T + bands[2] + 12)}
                    y={r2(r.y)}
                    dy="0.36em"
                    fontSize={narrow ? 20 : 24}
                    className="font-display"
                    fill="var(--fg)"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: seen ? 1 : 0 }}
                    transition={{ duration: 0.6, delay: DRAW + 0.6 }}
                  >
                    ?
                  </motion.text>
                </g>
              );
            })}
            <circle cx={r2(S[0])} cy={r2(S[1])} r={4.5} fill="var(--fg)" />
          </svg>
        </div>
        <figcaption className="mt-3 text-xs leading-relaxed text-faint">
          Regardless of the path taken to reach the same accuracy, do their uncertainty bands end up equally wide?
        </figcaption>
      </figure>
    </MotionConfig>
  );
}
