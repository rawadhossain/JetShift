// Lengths are in units of the drawing radius; times in seconds within one cycle.
// The layout is ATLAS's end-on view, squeezed the way the Atlantis event display does it:
// pixel and strip layers, the solenoid, the LAr and tile calorimeters, then the muon chambers.
export const CYCLE = 13;
const GROW = 1.1;
const XFADE = 0.8;
const TAU = Math.PI * 2;
const TRACKER = [0.035, 0.05, 0.065, 0.1, 0.125, 0.15, 0.175]; // three pixel layers, four strip layers
const SOLENOID = 0.3;
const CALO = 0.33; // inner face of the calorimeter
const LAYERS = [
  { r0: 0.33, r1: 0.44, n: 128 }, // LAr electromagnetic
  { r0: 0.46, r1: 0.555, n: 64 }, // tile, two samplings
  { r0: 0.565, r1: 0.655, n: 64 },
];
const MUON = [0.75, 0.85, 0.95];
const SECTORS = 16; // eight large and eight small muon sectors

type Track = { pts: number[]; hits: number[]; pt: number; delay: number; dur: number; neutral: boolean; jet: boolean; muon: boolean };
type Hit = { layer: number; cell: number; e: number; t: number; jet: boolean };
export type Collision = { tracks: Track[]; hits: Hit[]; axis: number; cores: number[]; sv: number[]; mu: number; met: number; emax: number[] };
export type View = {
  w: number; h: number; cx: number; cy: number; R: number; dpr: number; font: string;
  col: Record<"all" | "c20" | "fg" | "muted" | "line", string>; blue: HTMLCanvasElement; amber: HTMLCanvasElement;
};

// mulberry32, so the still frame is the same picture on every visit
function prng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A top event is a top pair: the tagged top jet (b plus the W's two quarks) recoils against
// the other top, seen as a b jet, a muon and missing energy. The other kind is a plain dijet.
export function makeCollision(seed: number, top: boolean, few: boolean): Collision {
  const rnd = prng(seed);
  const wobble = (s: number) => (rnd() + rnd() - 1) * s;
  const ev: Collision = { tracks: [], hits: [], axis: rnd() * TAU, cores: [], sv: [], mu: NaN, met: NaN, emax: [] };

  // Neutrals fly straight. Charged tracks bend only inside the solenoid, and jet particles are
  // aimed so they land on their core. Only the muon gets through the calorimeter.
  const particle = (phi: number, pt: number, { jet = false, neutral = false, muon = false, from = [0, 0] } = {}) => {
    const q = rnd() < 0.5 ? -1 : 1;
    let rho = neutral ? Infinity : pt * 0.32;
    const curler = 2 * rho < SOLENOID;
    let th = jet ? phi - q * Math.asin(SOLENOID / (2 * rho)) : phi;
    let [x, y] = from;
    const pts = [x, y];
    const hits: number[] = [];
    const radii = neutral ? [] : muon ? [...TRACKER, ...MUON] : TRACKER;
    const end = muon ? MUON[2] + 0.04 : CALO;
    for (let s = 0; s < 5.5 * rho && x * x + y * y < end * end; s += 0.012) {
      if (x * x + y * y < SOLENOID * SOLENOID) th += (q * 0.012) / rho;
      x += Math.cos(th) * 0.012;
      y += Math.sin(th) * 0.012;
      if (curler) rho *= 0.995; // loopers lose energy and spiral in
      pts.push(x, y);
      while (hits.length < radii.length && x * x + y * y >= radii[hits.length] ** 2) hits.push(pts.length / 2 - 1);
    }
    const delay = muon ? 0.05 : rnd() * (jet ? 0.1 : 0.3);
    const dur = muon ? GROW * 1.7 : GROW;
    ev.tracks.push({ pts, hits, pt, delay, dur, neutral, jet, muon });
    if (curler) return;
    const c = (((Math.atan2(y, x) / TAU) % 1) + 1) % 1;
    const frac = muon ? [0.03, 0.03, 0.03] : neutral ? [0.8, 0.15, 0.05] : [0.3, 0.42, 0.28];
    const arrive = 0.5 + delay + dur * (muon ? 0.13 : 0.6); // when the tip reaches the calorimeter
    LAYERS.forEach((L, layer) => {
      const cell = Math.floor(c * L.n);
      for (const d of [-1, 0, 1])
        ev.hits.push({ layer, cell: (cell + d + L.n) % L.n, e: (muon ? 4 : pt) * frac[layer] * (d ? 0.15 : 0.7), t: arrive + layer * 0.12, jet: jet || muon });
    });
  };

  // a b hadron flies a few millimetres before it decays, so its tracks start off the beam line
  const displaced = (a: number) => [Math.cos(a) * 0.028, Math.sin(a) * 0.028];
  const jet = (axis: number, n: number, spread: number, from?: number[]) => {
    for (let i = 0; i < n; i++) particle(axis + wobble(spread), 2.5 + rnd() * 6, { jet: true, from });
    particle(axis + wobble(spread * 2), 3 + rnd() * 4, { jet: true, neutral: true });
  };

  ev.cores = top ? [-0.36, 0.02, 0.35].map((d) => ev.axis + d + wobble(0.04)) : [ev.axis];
  ev.cores.forEach((core, i) => jet(core, top ? (few ? 3 : 4) : few ? 6 : 9, top ? 0.03 : 0.08, top && i === 0 ? displaced(core) : undefined));
  const back = ev.axis + Math.PI + wobble(0.2);
  if (top) {
    jet(back, few ? 3 : 5, 0.05, displaced(back));
    ev.sv = [...displaced(ev.cores[0]), ...displaced(back)];
    ev.mu = back + 0.75 + wobble(0.2);
    particle(ev.mu, 7 + rnd() * 4, { muon: true });
    ev.met = back - 0.7 + wobble(0.2);
  } else jet(back, few ? 5 : 8, 0.09);
  for (let i = 0; i < (few ? 14 : 24); i++) particle(rnd() * TAU, 0.25 - Math.log(1 - rnd()) * 0.9);
  for (let i = 0; i < (few ? 3 : 5); i++) particle(rnd() * TAU, 0.4 + rnd() * 1.2, { neutral: true });

  ev.emax = LAYERS.map((L, layer) => {
    const sum = new Float32Array(L.n);
    for (const h of ev.hits) if (h.layer === layer) sum[h.cell] += h.e;
    return Math.max(...sum);
  });
  return ev;
}

// Every motion uses this one curve, so nothing runs to a different rhythm. The camera is the
// exception: it has to start and stop gently.
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x) ** 3);
const glide = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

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

// Screen position at radius r along angle a, shifted d sideways.
const along = ({ cx, cy, R }: View, a: number) => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return (r: number, d = 0): [number, number] => [cx + (c * r - s * d) * R, cy + (s * r + c * d) * R];
};

// Small sectors sit a little further out and overlap the large ones, as in the real barrel.
function chamber(ctx: CanvasRenderingContext2D, v: View, station: number, k: number) {
  const big = k % 2 === 0;
  const r = MUON[station] + (big ? 0 : 0.03);
  const [hw, th] = [r * (big ? 0.22 : 0.16), 0.012];
  const p = along(v, (k * TAU) / SECTORS);
  ctx.moveTo(...p(r - th, -hw));
  ctx.lineTo(...p(r - th, hw));
  ctx.lineTo(...p(r + th, hw));
  ctx.lineTo(...p(r + th, -hw));
  ctx.closePath();
}

function detector(ctx: CanvasRenderingContext2D, v: View) {
  const { cx, cy, R, dpr, col } = v;
  // Ring radii on whole device pixels keep the hairlines sharp where they run straight.
  const ring = (r: number) => Math.round(r * R * dpr) / dpr;
  ctx.globalAlpha = 0.5; // the transition-radiation tracker, a faint band rather than its many straws
  ctx.fillStyle = col.line;
  ctx.beginPath();
  ctx.arc(cx, cy, 0.28 * R, 0, TAU);
  ctx.arc(cx, cy, 0.2 * R, 0, TAU, true);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = Math.round(dpr) / dpr;
  ctx.strokeStyle = col.line;
  ctx.beginPath();
  for (const r of [0.015, ...TRACKER, SOLENOID, ...LAYERS.flatMap((L) => [L.r0, L.r1])]) {
    ctx.moveTo(cx + ring(r), cy);
    ctx.arc(cx, cy, ring(r), 0, TAU);
  }
  for (const L of LAYERS)
    for (let i = 0; i < L.n; i++) {
      const p = along(v, (i * TAU) / L.n);
      ctx.moveTo(...p(L.r0));
      ctx.lineTo(...p(L.r1));
    }
  for (let s = 0; s < MUON.length; s++) for (let k = 0; k < SECTORS; k++) chamber(ctx, v, s, k);
  for (let k = 1; k < SECTORS; k += 2) {
    const p = along(v, (k * TAU) / SECTORS); // the eight toroid coils
    for (const d of [-0.007, 0.007]) {
      ctx.moveTo(...p(0.78, d));
      ctx.lineTo(...p(0.92, d));
    }
  }
  ctx.stroke();
}

// Draws one event additively at local time t, faded by alpha (for the cross-fade); zoom brings in the labels.
function collision(ctx: CanvasRenderingContext2D, v: View, ev: Collision, t: number, alpha: number, zoom: number) {
  const { cx, cy, R, col } = v;
  const at = (a: number, r: number): [number, number] => [cx + Math.cos(a) * r * R, cy + Math.sin(a) * r * R];
  const stamp = (img: HTMLCanvasElement, x: number, y: number, r: number, a: number) => {
    ctx.globalAlpha = a * alpha;
    ctx.drawImage(img, x - r, y - r, 2 * r, 2 * r);
  };
  const label = (text: string, [x, y]: [number, number], a: number) => {
    ctx.globalAlpha = a * alpha;
    ctx.fillStyle = col.fg;
    ctx.fillText(text, x, y);
  };
  const tight = ease((t - 3) / 1.4);

  // Soft spray dims once the jet forms, so the eye goes to the cone. Showers start in the
  // electromagnetic layer and reach the tile layers a moment later.
  ctx.fillStyle = col.c20;
  LAYERS.forEach((L, layer) => {
    const energy = new Float32Array(L.n);
    for (const hit of ev.hits) if (hit.layer === layer) energy[hit.cell] += hit.e * ease((t - hit.t) / 0.5) * (hit.jet ? 1 : 1 - 0.6 * tight);
    const gap = (0.1 * TAU) / L.n;
    energy.forEach((e, i) => {
      const b = Math.min(1, (e / ev.emax[layer]) ** 0.85);
      if (b < 0.02) return;
      const a0 = (i * TAU) / L.n + gap / 2;
      const a1 = a0 + TAU / L.n - gap;
      ctx.globalAlpha = 0.9 * b * alpha;
      ctx.beginPath();
      ctx.arc(cx, cy, L.r1 * R, a0, a1);
      ctx.arc(cx, cy, L.r0 * R, a1, a0, true);
      ctx.fill();
    });
  });

  const dot = Math.max(1.5, R * 0.006); // tracker hits grow with the zoom
  for (const tr of ev.tracks) {
    const p = ease((t - 0.5 - tr.delay) / tr.dur);
    if (p <= 0) continue;
    const xy = (i: number): [number, number] => [cx + tr.pts[2 * i] * R, cy + tr.pts[2 * i + 1] * R];
    const last = tr.pts.length / 2 - 1;
    const i0 = Math.floor(p * last);
    const [j, k] = [Math.min(i0 + 1, last), p * last - i0];
    ctx.beginPath();
    ctx.moveTo(...xy(0));
    for (let i = 1; i <= i0; i++) ctx.lineTo(...xy(i));
    // The tip slides between samples rather than jumping from one to the next.
    const [[ax, ay], [bx, by]] = [xy(i0), xy(j)];
    const [x, y] = [ax + (bx - ax) * k, ay + (by - ay) * k];
    ctx.lineTo(x, y);
    const dim = tr.jet || tr.muon ? 1 : 1 - 0.55 * tight;
    ctx.setLineDash(tr.neutral ? [3, 4] : []);
    ctx.lineWidth = tr.neutral ? 1 : tr.muon ? 1.6 : 1 + Math.min(1, tr.pt / 6) * 0.8;
    ctx.strokeStyle = tr.neutral ? col.muted : tr.muon ? col.fg : col.all;
    ctx.globalAlpha = (tr.neutral ? 0.55 : tr.muon ? 0.85 : 0.2 + 0.7 * Math.min(1, tr.pt / 4)) * dim * alpha;
    ctx.stroke();
    if (!tr.neutral && p < 1) stamp(v.blue, x, y, (0.025 + 0.015 * Math.min(1, tr.pt / 6)) * R, (1 - p) * dim);
    tr.hits.forEach((h, layer) => {
      if (h > i0) return;
      const [hx, hy] = xy(h);
      if (layer < TRACKER.length) {
        ctx.fillStyle = tr.muon ? col.fg : col.all;
        ctx.globalAlpha = 0.9 * dim * alpha;
        ctx.fillRect(hx - dot / 2, hy - dot / 2, dot, dot);
        return;
      }
      ctx.beginPath();
      chamber(ctx, v, layer - TRACKER.length, Math.round(Math.atan2(hy - cy, hx - cx) / (TAU / SECTORS)));
      ctx.fillStyle = col.fg;
      ctx.globalAlpha = 0.2 * alpha;
      ctx.fill();
    });
  }
  ctx.setLineDash([]);
  if (!Number.isNaN(ev.mu)) label("µ", along(v, ev.mu)(0.7, 0.05), 0.8 * ease((t - 1.6) / 0.6));

  // The neutrino escapes unseen; the imbalance of everything else points to it.
  const m = Number.isNaN(ev.met) ? 0 : ease((t - 2.4) / 0.8);
  if (m > 0) {
    const p = along(v, ev.met);
    const len = 0.62 * m;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(...p(len));
    ctx.moveTo(...p(len - 0.035, -0.02));
    ctx.lineTo(...p(len));
    ctx.lineTo(...p(len - 0.035, 0.02));
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = col.fg;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.55 * alpha;
    ctx.stroke();
    ctx.setLineDash([]);
    label("ν", p(len + 0.06), 0.8 * m);
  }

  const beam = ease(t / 0.5);
  if (beam < 1) for (const s of [-1, 1]) stamp(v.blue, cx + s * (1 - beam) * 1.1 * R, cy, 0.05 * R, 0.9);
  const flash = ease((t - 0.45) / 0.75);
  if (flash > 0 && flash < 1) stamp(v.blue, cx, cy, R * (0.04 + 0.18 * flash), 0.7 * (1 - flash));

  if (tight <= 0) return;
  const hw = 0.9 - 0.4 * tight;
  ctx.beginPath();
  ctx.moveTo(...at(ev.axis - hw, 0.05));
  ctx.lineTo(...at(ev.axis - hw, 0.68));
  ctx.arc(cx, cy, 0.68 * R, ev.axis - hw, ev.axis + hw);
  ctx.lineTo(...at(ev.axis + hw, 0.05));
  ctx.arc(cx, cy, 0.05 * R, ev.axis + hw, ev.axis - hw, true);
  ctx.globalAlpha = 0.06 * tight * alpha;
  ctx.fillStyle = col.all;
  ctx.fill();
  ctx.globalAlpha = 0.3 * tight * alpha;
  ctx.strokeStyle = col.fg;
  ctx.lineWidth = 1;
  ctx.stroke();
  for (const core of ev.cores) stamp(v.amber, ...at(core, 0.5), 0.1 * R, 0.8 * tight);

  // Close up: each core's axis back to where it came from, the b's decay vertex, and what made each core.
  if (zoom <= 0) return;
  const top = ev.cores.length === 3;
  ev.cores.forEach((core, i) => {
    ctx.beginPath();
    ctx.moveTo(...(top && i === 0 ? ([cx + ev.sv[0] * R, cy + ev.sv[1] * R] as [number, number]) : ([cx, cy] as [number, number])));
    ctx.lineTo(...at(core, 0.66));
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = col.c20;
    ctx.globalAlpha = 0.6 * zoom * alpha;
    ctx.stroke();
    label(top ? ["b", "q", "q̄"][i] : "quark or gluon", at(core, 0.71), zoom);
  });
  ctx.setLineDash([]);
  ctx.strokeStyle = col.fg;
  ctx.globalAlpha = 0.8 * zoom * alpha;
  ctx.beginPath();
  for (let i = 0; i < ev.sv.length; i += 2) {
    ctx.moveTo(cx + ev.sv[i] * R + 0.012 * R, cy + ev.sv[i + 1] * R);
    ctx.arc(cx + ev.sv[i] * R, cy + ev.sv[i + 1] * R, 0.012 * R, 0, TAU);
  }
  ctx.stroke();
}

// The camera glides in on the tagged jet after it forms, holds, and pulls back before the next event.
const zoomAt = (t: number) => glide((t - 5) / 1.6) - glide((t - 9.4) / 1.6);

// The old event fades out over XFADE while the new one's beams come in, so there is never a hard cut.
export function paint(ctx: CanvasRenderingContext2D, v: View, time: number, event: (n: number) => Collision) {
  const n = Math.floor(time / CYCLE);
  const t = time - n * CYCLE;
  const ev = event(n);
  const z = zoomAt(t);
  // the point 0.4 out along the jet slides to the centre while the scale grows
  const k = 1 + 1.2 * z;
  const [dx, dy] = [Math.cos(ev.axis) * 0.4 * v.R, Math.sin(ev.axis) * 0.4 * v.R];
  const cam = { ...v, R: v.R * k, cx: v.cx + dx * (1 - z - k), cy: v.cy + dy * (1 - z - k) };

  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, v.w, v.h);
  detector(ctx, cam);
  ctx.globalCompositeOperation = "lighter";
  ctx.font = v.font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (n > 0 && t < XFADE) collision(ctx, cam, event(n - 1), t + CYCLE, 1 - ease(t / XFADE), 0);
  collision(ctx, cam, ev, t, 1, z);

  // A round lens: the close-up fades out at the rim instead of hitting the canvas edge.
  const r = Math.min(v.w, v.h) / 2;
  const lens = ctx.createRadialGradient(v.cx, v.cy, r * 0.92, v.cx, v.cy, r);
  lens.addColorStop(0, "#000");
  lens.addColorStop(1, "transparent");
  ctx.globalCompositeOperation = "destination-in";
  ctx.globalAlpha = 1;
  ctx.fillStyle = lens;
  ctx.fillRect(0, 0, v.w, v.h);
}
