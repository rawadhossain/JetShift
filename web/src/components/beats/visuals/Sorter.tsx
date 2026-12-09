"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LayoutGroup, MotionConfig, motion, useInView } from "motion/react";
import { makeJet, prng, r2, type Particle } from "./jets";

// Each jet: really a top jet?, the tray it lands in under recipe A, and the slider value
// where it moves to the other tray (if it ever does). One top jet is missed, one background
// jet slips into the top tray, as with any real tagger.
const SPEC: [boolean, boolean, number?][] = [
  [true, true], [true, true], [true, true, 0.3], [true, true], [true, true, 0.68], [true, true], [true, true], [true, false],
  [false, false], [false, false], [false, false, 0.5], [false, false], [false, false], [false, false, 0.88], [false, false], [false, true],
];
type Jet = { id: number; top: boolean; startTop: boolean; flip?: number; ps: Particle[] };
const JETS: Jet[] = SPEC.map(([top, startTop, flip], id) => ({
  id, top, startTop, flip,
  ps: makeJet(101 + id * 37, top).sort((a, b) => +a.core - +b.core), // cores drawn last, on top
}));

// the order they come off the tagger, shuffled once
const ORDER = JETS.map((j) => j.id);
const rnd = prng(7);
for (let i = ORDER.length - 1; i > 0; i--) {
  const k = Math.floor(rnd() * (i + 1));
  [ORDER[i], ORDER[k]] = [ORDER[k], ORDER[i]];
}
const RANK = ORDER.map((_, id) => ORDER.indexOf(id));

const inTop = (j: Jet, t: number) => (j.flip !== undefined && t >= j.flip ? !j.startTop : j.startTop);

// Recipe B spreads the soft spray and shifts particles continuously as you drag.
// Borderline jets (with `flip`) reshape most: a top jet's three cores drift together,
// while a background jet's spray splits into separate lobes.
function place(j: Jet, p: Particle, t: number) {
  const angle = Math.atan2(p.y, p.x);
  const swirl = t * (p.core ? 0.08 : 0.28) * (j.id % 2 === 0 ? 1 : -1);
  let s = 1 + t * (p.core ? 0.06 : 0.34);
  let dx = 0;
  let dy = 0;
  if (j.flip !== undefined && j.top) {
    s = p.core ? 1 - 0.62 * t : 1 + 0.36 * t;
  }
  if (j.flip !== undefined && !j.top && !p.core && p.e > 0.1) {
    dx = Math.sign(p.x || 1) * 0.52 * t;
    dy = Math.sin(angle * 2) * 0.14 * t;
  }
  const cos = Math.cos(swirl);
  const sin = Math.sin(swirl);
  const rx = p.x * cos - p.y * sin;
  const ry = p.x * sin + p.y * cos;
  return [r2(rx * s + dx), r2(ry * s + dy)];
}

function Glyph({ j, t, moved, nearFlip }: { j: Jet; t: number; moved: boolean; nearFlip: boolean }) {
  const stroke = moved ? "var(--fg)" : nearFlip ? "var(--accent)" : "var(--line-strong)";
  return (
    <svg viewBox="-1.2 -1.2 2.4 2.4" className="block size-[38px] sm:size-[52px]" aria-hidden="true">
      <circle
        r={1.12}
        fill="none"
        stroke={stroke}
        strokeWidth={moved || nearFlip ? 1.35 : 1}
        strokeDasharray={nearFlip && !moved ? "0.24 0.14" : undefined}
        vectorEffect="non-scaling-stroke"
      />
      {j.ps.map((p, k) => {
        const [x, y] = place(j, p, t);
        const r = p.core ? 0.11 + 0.1 * p.e : p.e > 0.1 ? 0.095 : 0.065;
        return <circle key={k} cx={x} cy={y} r={r2(r)} fill={p.core ? "var(--c20)" : "var(--all)"} opacity={p.e > 0.1 ? 1 : 0.55} />;
      })}
    </svg>
  );
}

function Tray({ title, jets, t }: { title: string; jets: Jet[]; t: number }) {
  return (
    <div>
      <p className="mb-2 text-center text-sm text-muted">{title}</p>
      <ul className="flex min-h-[12.5rem] flex-wrap content-start justify-center gap-x-1.5 gap-y-1 rounded-2xl border border-line p-2.5 sm:min-h-[9rem] sm:p-3">
        {jets.map((j) => {
          const moved = inTop(j, t) !== j.startTop;
          const nearFlip = j.flip !== undefined && !moved && t > 0 && j.flip - t < 0.15;
          return (
            <motion.li
              key={j.id}
              layout="position"
              layoutId={`jet${j.id}`}
              initial={false}
              transition={{ type: "spring", stiffness: 460, damping: 34, mass: 0.65 }}
              className="flex flex-col items-center"
            >
              <Glyph j={j} t={t} moved={moved} nearFlip={nearFlip} />
              <span className={`h-4 text-[11px] leading-4 ${moved ? "text-fg" : nearFlip ? "text-accent" : "invisible"}`}>
                {moved ? "moved" : "shifting"}
              </span>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}

export function Sorter() {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box, { amount: 0.35 });
  const [t, setT] = useState(0);
  // The first render shows every jet sorted (that is also the reduced-motion picture). In a
  // browser that allows motion, they are taken back and come off the tagger one by one,
  // only while the sorter is on screen.
  const [cursor, setCursor] = useState(JETS.length);
  useEffect(() => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setCursor(-1);
  }, []);
  useEffect(() => {
    if (!inView || cursor >= JETS.length) return;
    const timer = setTimeout(() => setCursor((c) => c + 1), cursor < 0 ? 500 : 320);
    return () => clearTimeout(timer);
  }, [inView, cursor]);

  const sorted = JETS.filter((j) => RANK[j.id] < cursor);
  const order = (a: Jet, b: Jet) => +(inTop(a, t) !== a.startTop) - +(inTop(b, t) !== b.startTop) || RANK[a.id] - RANK[b.id];
  const incoming = cursor >= 0 && cursor < JETS.length ? JETS[ORDER[cursor]] : null;
  const moved = JETS.some((j) => inTop(j, t) !== j.startTop);
  const near = JETS.some((j) => j.flip !== undefined && inTop(j, t) === j.startTop && t > 0 && j.flip - t < 0.15);
  const where = t < 0.05 ? "Recipe A" : t > 0.95 ? "Recipe B" : "Blending A → B";
  const flips = JETS.flatMap((j) => (j.flip !== undefined ? [j.flip] : []));
  const scrub = (val: number) => {
    if (cursor < JETS.length) setCursor(JETS.length);
    setT(val);
  };

  return (
    <MotionConfig reducedMotion="user">
      <figure aria-labelledby={`${id}-cap`}>
        <p id={`${id}-cap`} className="sr-only">
          Illustration: a tagger sorts jets into a top quark tray and a background tray. Top-quark jets show three energy cores, other jets one.
          Changing the simulation recipe reshapes the jets a little, and a few of them land in the other tray.
        </p>
        <div ref={box} aria-hidden="true">
          <LayoutGroup id="sorter">
            <div className="mx-auto flex w-fit items-center gap-3 rounded-full border border-line-strong bg-surface py-1.5 pl-5 pr-1.5">
              <span className="text-sm">Tagger</span>
              <div className="grid size-[50px] place-items-center rounded-full border border-dashed border-line-strong sm:size-16">
                {incoming && (
                  <motion.div key={incoming.id} layoutId={`jet${incoming.id}`} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }}>
                    <Glyph j={incoming} t={t} moved={false} nearFlip={false} />
                  </motion.div>
                )}
              </div>
            </div>
            <div className="relative mx-auto h-9 w-1/2">
              <div className="absolute left-1/2 top-0 h-5 border-l border-line-strong" />
              <div className="absolute inset-x-0 bottom-0 h-4 rounded-t-lg border-x border-t border-line-strong" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Tray title="Top quark" t={t} jets={sorted.filter((j) => inTop(j, t)).sort(order)} />
              <Tray title="Background" t={t} jets={sorted.filter((j) => !inTop(j, t)).sort(order)} />
            </div>
          </LayoutGroup>
        </div>

        <div className="mt-8">
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor={id} className="text-sm text-fg">Simulation recipe</label>
            <span aria-hidden="true" className="text-xs text-muted">{where}</span>
          </div>
          <div className="mt-1 flex items-center gap-4 text-sm text-muted">
            <span aria-hidden="true">A</span>
            <div className="relative flex h-11 w-full items-center">
              <div className="pointer-events-none absolute inset-x-0 h-1.5 rounded-full bg-line-strong">
                <div className="h-full rounded-full bg-accent" style={{ width: `${t * 100}%` }} />
                {flips.map((f) => (
                  <span
                    key={f}
                    className={`absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${t >= f ? "bg-bg/80" : "bg-fg/45"}`}
                    style={{ left: `${f * 100}%` }}
                  />
                ))}
              </div>
              <input
                id={id}
                type="range"
                min={0}
                max={1}
                step={0.005}
                value={t}
                aria-valuetext={where}
                onPointerDown={() => cursor < JETS.length && setCursor(JETS.length)}
                onInput={(e) => scrub(Number((e.target as HTMLInputElement).value))}
                onChange={(e) => scrub(Number(e.target.value))}
                className="relative z-10 h-11 w-full cursor-pointer appearance-none bg-transparent [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-accent [&::-moz-range-track]:h-1.5 [&::-moz-range-track]:bg-transparent [&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:-mt-[7px] [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-accent"
              />
            </div>
            <span aria-hidden="true">B</span>
          </div>
          <p aria-live="polite" className="mt-1 text-sm text-muted">
            {moved ? "Ringed jets landed in the other tray." : near ? "Borderline jets are shifting toward the other tray." : "Slide to change the recipe."}
          </p>
        </div>
      </figure>
    </MotionConfig>
  );
}
