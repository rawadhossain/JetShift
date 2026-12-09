// Lengths are in units of the drawing radius; times in seconds within one cycle.
export const CYCLE = 8;
const GROW = 0.9;
const XFADE = 0.6;
const CELLS = 64;
const TAU = Math.PI * 2;
const CALO = 0.6; // inner face of the calorimeter
const LAYERS = [[0.63, 0.78], [0.8, 0.95]];

type Track = { pts: number[]; pt: number; delay: number; neutral: boolean; jet: boolean };
export type Collision = { tracks: Track[]; hits: { cell: number; e: number; t: number; jet: boolean }[]; axis: number; cores: number[]; emax: number };
export type View = { w: number; h: number; cx: number; cy: number; R: number; dpr: number; col: Record<"all" | "c20" | "fg" | "muted" | "line", string>; blue: HTMLCanvasElement; amber: HTMLCanvasElement };

// mulberry32, so the still frame is the same picture on every visit
function prng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCollision(seed: number, top: boolean, few: boolean): Collision {
  const rnd = prng(seed);
  const wobble = (s: number) => (rnd() + rnd() - 1) * s;
  const ev: Collision = { tracks: [], hits: [], axis: rnd() * TAU, cores: [], emax: 0 };

  // Neutrals fly straight (infinite radius). Jet particles are aimed so they land on their core after bending.
  const particle = (phi: number, pt: number, jet: boolean, neutral = false) => {
    const q = rnd() < 0.5 ? -1 : 1;
    let rho = neutral ? Infinity : pt * 0.32;
    const curler = 2 * rho < CALO;
    let th = jet ? phi - q * Math.asin(CALO / (2 * rho)) : phi;
    let [x, y] = [0, 0];
    const pts = [0, 0];
    for (let s = 0; s < 5.5 * rho && x * x + y * y < CALO * CALO; s += 0.015) {
      th += (q * 0.015) / rho;
      x += Math.cos(th) * 0.015;
      y += Math.sin(th) * 0.015;
      if (curler) rho *= 0.995; // loopers lose energy and spiral in
      pts.push(x, y);
    }
    const delay = rnd() * (jet ? 0.1 : 0.3);
    ev.tracks.push({ pts, pt, delay, neutral, jet });
    if (curler) return;
    const c = Math.floor((((Math.atan2(y, x) / TAU) % 1) + 1) % 1 * CELLS);
    (neutral ? [0.75, 0.25] : [0.45, 0.55]).forEach((f, layer) => {
      for (const d of [-1, 0, 1])
        ev.hits.push({ cell: layer * CELLS + ((c + d + CELLS) % CELLS), e: pt * f * (d ? 0.15 : 0.7), t: 0.5 + delay + GROW * 0.6, jet });
    });
  };

  ev.cores = top ? [-0.36, 0.02, 0.35].map((d) => ev.axis + d + wobble(0.04)) : [ev.axis];
  for (const core of ev.cores) {
    for (let i = 0; i < (top ? (few ? 3 : 4) : few ? 6 : 9); i++) particle(core + wobble(top ? 0.03 : 0.08), (top ? 2.5 : 3) + rnd() * 6, true);
    particle(core + wobble(0.06), 3 + rnd() * 4, true, true);
  }
  for (let i = 0; i < (few ? 14 : 24); i++) particle(rnd() * TAU, 0.25 - Math.log(1 - rnd()) * 0.9, false);
  for (let i = 0; i < (few ? 3 : 5); i++) particle(rnd() * TAU, 0.4 + rnd() * 1.2, false, true);

  const sum = new Float32Array(2 * CELLS);
  for (const h of ev.hits) sum[h.cell] += h.e;
  ev.emax = Math.max(...sum);
  return ev;
}

// Every motion uses this one curve, so nothing runs to a different rhythm.
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x) ** 3);

// A soft round glow, drawn once. Stamping it is much cheaper than a gradient or shadowBlur every frame.
export function glow(colour: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 4; i++) grad.addColorStop(i / 4, `rgba(255,255,255,${(1 - (i / 4) ** 2) ** 2})`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  g.globalCompositeOperation = "source-in"; // keep the falloff, take the colour; works for any CSS colour syntax
  g.fillStyle = colour;
  g.fillRect(0, 0, 128, 128);
  return c;
}

function detector(ctx: CanvasRenderingContext2D, { cx, cy, R, dpr, col }: View) {
  // Ring radii on whole device pixels keep the hairlines sharp where they run straight.
  const ring = (r: number) => Math.round(r * R * dpr) / dpr;
  ctx.lineWidth = Math.round(dpr) / dpr;
  ctx.strokeStyle = col.line;
  ctx.beginPath();
  for (const [r0, r1] of LAYERS) {
    for (const r of [r0, r1]) {
      ctx.moveTo(cx + ring(r), cy);
      ctx.arc(cx, cy, ring(r), 0, TAU);
    }
    for (let i = 0; i < CELLS; i++) {
      const [c, s] = [Math.cos((i * TAU) / CELLS) * R, Math.sin((i * TAU) / CELLS) * R];
      ctx.moveTo(cx + c * r0, cy + s * r0);
      ctx.lineTo(cx + c * r1, cy + s * r1);
    }
  }
  ctx.stroke();
  ctx.strokeStyle = col.muted;
  ctx.beginPath();
  ctx.arc(cx, cy, ring(0.035), 0, TAU);
  ctx.stroke();
}

// Draws one event additively at local time t, faded by alpha (for the cross-fade).
function collision(ctx: CanvasRenderingContext2D, v: View, ev: Collision, t: number, alpha: number) {
  const { cx, cy, R, col } = v;
  const at = (a: number, r: number): [number, number] => [cx + Math.cos(a) * r * R, cy + Math.sin(a) * r * R];
  const stamp = (img: HTMLCanvasElement, x: number, y: number, r: number, a: number) => {
    ctx.globalAlpha = a * alpha;
    ctx.drawImage(img, x - r, y - r, 2 * r, 2 * r);
  };
  const tight = ease((t - 2.3) / 1.4);

  // Soft spray dims once the jet forms, so the eye goes to the cone.
  const energy = new Float32Array(2 * CELLS);
  for (const hit of ev.hits) energy[hit.cell] += hit.e * ease((t - hit.t) / 0.5) * (hit.jet ? 1 : 1 - 0.6 * tight);
  ctx.fillStyle = col.c20;
  energy.forEach((e, i) => {
    const b = Math.min(1, (e / ev.emax) ** 0.85);
    if (b < 0.02) return;
    const [r0, r1] = LAYERS[i < CELLS ? 0 : 1];
    const a0 = ((i % CELLS) * TAU) / CELLS + 0.006;
    const a1 = a0 + TAU / CELLS - 0.012;
    ctx.globalAlpha = 0.9 * b * alpha;
    ctx.beginPath();
    ctx.arc(cx, cy, r1 * R, a0, a1);
    ctx.arc(cx, cy, r0 * R, a1, a0, true);
    ctx.fill();
  });

  for (const tr of ev.tracks) {
    const p = ease((t - 0.5 - tr.delay) / GROW);
    if (p <= 0) continue;
    const last = tr.pts.length / 2 - 1;
    const i0 = Math.floor(p * last);
    const [j, k] = [Math.min(i0 + 1, last), p * last - i0];
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let i = 1; i <= i0; i++) ctx.lineTo(cx + tr.pts[2 * i] * R, cy + tr.pts[2 * i + 1] * R);
    // The tip slides between samples rather than jumping from one to the next.
    const x = cx + (tr.pts[2 * i0] + (tr.pts[2 * j] - tr.pts[2 * i0]) * k) * R;
    const y = cy + (tr.pts[2 * i0 + 1] + (tr.pts[2 * j + 1] - tr.pts[2 * i0 + 1]) * k) * R;
    ctx.lineTo(x, y);
    const dim = tr.jet ? 1 : 1 - 0.55 * tight;
    ctx.setLineDash(tr.neutral ? [3, 4] : []);
    ctx.lineWidth = tr.neutral ? 1 : 1 + Math.min(1, tr.pt / 6) * 0.8;
    ctx.strokeStyle = tr.neutral ? col.muted : col.all;
    ctx.globalAlpha = (tr.neutral ? 0.55 : 0.2 + 0.7 * Math.min(1, tr.pt / 4)) * dim * alpha;
    ctx.stroke();
    if (!tr.neutral && p < 1) stamp(v.blue, x, y, (0.025 + 0.015 * Math.min(1, tr.pt / 6)) * R, (1 - p) * dim);
  }
  ctx.setLineDash([]);

  const beam = ease(t / 0.5);
  if (beam < 1) for (const s of [-1, 1]) stamp(v.blue, cx + s * (1 - beam) * 1.1 * R, cy, 0.05 * R, 0.9);
  const flash = ease((t - 0.45) / 0.75);
  if (flash > 0 && flash < 1) stamp(v.blue, cx, cy, R * (0.04 + 0.18 * flash), 0.7 * (1 - flash));

  if (tight <= 0) return;
  const hw = 0.9 - 0.4 * tight;
  ctx.beginPath();
  ctx.moveTo(...at(ev.axis - hw, 0.08));
  ctx.lineTo(...at(ev.axis - hw, 0.99));
  ctx.arc(cx, cy, 0.99 * R, ev.axis - hw, ev.axis + hw);
  ctx.lineTo(...at(ev.axis + hw, 0.08));
  ctx.arc(cx, cy, 0.08 * R, ev.axis + hw, ev.axis - hw, true);
  ctx.globalAlpha = 0.06 * tight * alpha;
  ctx.fillStyle = col.all;
  ctx.fill();
  ctx.globalAlpha = 0.3 * tight * alpha;
  ctx.strokeStyle = col.fg;
  ctx.lineWidth = 1;
  ctx.stroke();
  for (const core of ev.cores) stamp(v.amber, ...at(core, 0.79), 0.12 * R, 0.8 * tight);
}

// The old event fades out over XFADE while the new one's beams come in, so there is never a hard cut.
export function paint(ctx: CanvasRenderingContext2D, v: View, time: number, event: (n: number) => Collision) {
  const n = Math.floor(time / CYCLE);
  const t = time - n * CYCLE;
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, v.w, v.h);
  detector(ctx, v);
  ctx.globalCompositeOperation = "lighter";
  if (n > 0 && t < XFADE) collision(ctx, v, event(n - 1), t + CYCLE, 1 - ease(t / XFADE));
  collision(ctx, v, event(n), t, 1);
}
