"use client";

import { useEffect, useRef, useState } from "react";
import { CYCLE, glow, makeCollision, paint, type Collision, type View } from "./HeroCanvas.draw";

export function HeroCanvas() {
  const figRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const clock = useRef(0); // seconds shown so far; survives pause and the effect re-running
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false);
  const [top, setTop] = useState(true);

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setStill(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const fig = figRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!fig || !canvas || !ctx) return;
    const css = getComputedStyle(document.documentElement);
    const col = Object.fromEntries(["all", "c20", "fg", "muted", "line"].map((k) => [k, css.getPropertyValue(`--${k}`).trim()])) as View["col"];
    const font = `500 12px ${css.getPropertyValue("--font-mona").trim() || "sans-serif"}`;
    const view: View = { w: 0, h: 0, cx: 0, cy: 0, R: 0, dpr: 1, font, col, blue: glow(col.all), amber: glow(col.c20) };
    const events = new Map<string, Collision>();
    let [w, h, raf, last, visible, shown] = [0, 0, 0, 0, true, -1];

    const event = (n: number) => {
      const key = `${n}${w < 640}`;
      if (!events.has(key)) {
        if (events.size > 3) events.clear();
        events.set(key, makeCollision(n * 7919 + 11, n % 2 === 0, w < 640));
      }
      return events.get(key)!;
    };

    // The still frame is the first cycle (a top jet) with its cone fully formed, before the close-up.
    const frame = () => {
      const time = still ? 4.8 : clock.current;
      const n = Math.floor(time / CYCLE);
      if (n !== shown) {
        shown = n;
        setTop(n % 2 === 0);
      }
      paint(ctx, view, time, event);
    };

    // Time comes from the frame clock, so a dropped frame skips ahead instead of slowing the film.
    // The first rAF stamp can be a touch older than performance.now(), hence the floor at zero.
    const tick = (now: number) => {
      clock.current += Math.max(0, Math.min(now - last, 100)) / 1000;
      last = now;
      frame();
      raf = requestAnimationFrame(tick);
    };

    const sync = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      raf = visible && !document.hidden && !paused && !still && w > 0 ? requestAnimationFrame(tick) : 0;
    };

    const resize = new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      [w, h] = [fig.clientWidth, fig.clientHeight];
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Centre on a pixel centre when the hairline is an odd number of device pixels wide.
      const snap = (x: number) => (Math.floor(x * dpr) + (Math.round(dpr) % 2) / 2) / dpr;
      Object.assign(view, { w, h, cx: snap(w / 2), cy: snap(h / 2), R: Math.min(w, h) * 0.46, dpr });
      if (w > 0) frame(); // resizing clears the canvas, so redraw even when stopped
      sync();
    });
    const onScreen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    resize.observe(fig);
    onScreen.observe(fig);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      onScreen.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [paused, still]);

  return (
    <figure ref={figRef} className="relative size-full">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Stylised end-on view of a collision in the ATLAS detector. Curved tracks leave hits in the inner tracker, light up calorimeter cells and gather into jets; in top-quark events a muon reaches the outer chambers and an arrow marks the escaping neutrino. The view then zooms in on the jet to show its cores."
        className="absolute inset-0 size-full"
      />
      <p className="absolute left-1/2 top-full mt-1 inline-flex -translate-x-1/2 items-center gap-2 whitespace-nowrap sm:left-3 sm:top-3 sm:mt-0 sm:translate-x-0 rounded-full border border-white/8 bg-[rgba(16,19,26,0.7)] px-3 py-1 text-xs text-muted">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-c20" />
        {top ? "Top-quark jet: three cores" : "Quark or gluon jet: one core"}
      </p>
      {!still && (
        // rounded-full! beats the global :focus-visible radius; ::before pads the 32 px circle to a 44 px target.
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          aria-label={paused ? "Play animation" : "Pause animation"}
          aria-pressed={paused}
          className="absolute bottom-2 right-2 grid size-8 place-items-center rounded-full! border border-white/8 bg-[rgba(16,19,26,0.7)] text-muted transition-colors before:absolute before:-inset-1.5 hover:text-fg motion-reduce:hidden"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
            {paused ? <path d="M7 4.5v15l12.5-7.5z" /> : <path d="M6 4.5h4v15H6zM14 4.5h4v15h-4z" />}
          </svg>
        </button>
      )}
    </figure>
  );
}
