import { useEffect, useState } from "react";

// mulberry32, so the server and every browser draw the same jets
export function prng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// SVG coordinates go out rounded: engines can differ in the last bit of sin and cos, and React
// would flag that as a hydration mismatch.
export const r2 = (x: number) => Math.round(x * 100) / 100;

export type Particle = { x: number; y: number; e: number; core: boolean };

// A jet seen head-on, in units of its radius. A top-quark jet has three energy cores, a quark or
// gluon jet has one. e is the particle's share of energy, roughly 0 to 1.
export function makeJet(seed: number, top: boolean): Particle[] {
  const rnd = prng(seed);
  const g = () => rnd() + rnd() - 1;
  const turn = rnd() * Math.PI * 2;
  const cores = top
    ? [0, 1, 2].map((i) => [0.5 * Math.cos(turn + i * 2.09 + g() * 0.35), 0.5 * Math.sin(turn + i * 2.09 + g() * 0.35)])
    : [[g() * 0.08, g() * 0.08]];
  const ps: Particle[] = [];
  for (const [cx, cy] of cores) {
    ps.push({ x: cx, y: cy, e: 0.65 + rnd() * 0.35, core: true });
    for (let i = 0; i < (top ? 4 : 9); i++) ps.push({ x: cx + g() * (top ? 0.2 : 0.38), y: cy + g() * (top ? 0.2 : 0.38), e: 0.12 + rnd() * 0.3, core: false });
  }
  for (let i = 0; i < 6; i++) ps.push({ x: g() * 0.85, y: g() * 0.85, e: 0.02 + rnd() * 0.06, core: false });
  return ps;
}

// Reduced motion is read after mount, so the first render is the same on server and client.
export function useStill() {
  const [still, setStill] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setStill(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return still;
}
