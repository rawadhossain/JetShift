"use client";

// The parts every chart shares: a frame with legend, error-bar note and a text version, a width
// that follows the container (so labels keep their size on a phone), markers, axes and a tooltip.
import { useEffect, useRef, useState } from "react";
import type { ScaleLinear, ScaleLogarithmic } from "d3-scale";

export type Shape = "circle" | "diamond" | "square" | "up" | "down";
export type Style = "filled" | "hollow" | "ringed";
type Scale = ScaleLinear<number, number> | ScaleLogarithmic<number, number>;

export function useWidth(initial = 720) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

export function Marker({ shape, style = "filled", color, r = 5.5 }: { shape: Shape; style?: Style; color: string; r?: number }) {
  const big = style === "ringed" ? r * 1.55 : r;
  const fill = style === "hollow" ? "var(--bg)" : color;
  const d = {
    circle: null,
    square: `M${-big * 0.85},${-big * 0.85}h${big * 1.7}v${big * 1.7}h${-big * 1.7}z`,
    diamond: `M0,${-big * 1.2}L${big * 1.2},0L0,${big * 1.2}L${-big * 1.2},0z`,
    up: `M0,${-big * 1.15}L${big * 1.1},${big * 0.8}L${-big * 1.1},${big * 0.8}z`,
    down: `M0,${big * 1.15}L${big * 1.1},${-big * 0.8}L${-big * 1.1},${-big * 0.8}z`,
  }[shape];
  const common = { fill, stroke: style === "ringed" ? "var(--fg)" : color, strokeWidth: style === "ringed" ? 2.2 : 1.6 };
  return d ? <path d={d} {...common} /> : <circle r={big} {...common} />;
}

export function ErrorBars({ x, y, dx = 0, dy = 0, color }: { x: number; y: number; dx?: number; dy?: number; color: string }) {
  return (
    <g stroke={color} strokeWidth={1.3} opacity={0.75}>
      {dx > 0 && <path d={`M${x - dx},${y}H${x + dx}M${x - dx},${y - 3}v6M${x + dx},${y - 3}v6`} />}
      {dy > 0 && <path d={`M${x},${y - dy}V${y + dy}M${x - 3},${y - dy}h6M${x - 3},${y + dy}h6`} />}
    </g>
  );
}

// A focusable point; arrow keys move between points of the same chart.
export function Point({ x, y, label, onShow, children }: { x: number; y: number; label: string; onShow: (on: boolean) => void; children: React.ReactNode }) {
  const step = (e: React.KeyboardEvent<SVGGElement>) => {
    if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    const all = [...(e.currentTarget.ownerSVGElement?.querySelectorAll<SVGGElement>("[data-pt]") ?? [])];
    const i = all.indexOf(e.currentTarget) + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1);
    all[(i + all.length) % all.length]?.focus();
  };
  return (
    <g
      data-pt=""
      tabIndex={0}
      role="img"
      aria-label={label}
      transform={`translate(${x},${y})`}
      className="cursor-pointer outline-none [&>*]:origin-center [&>*]:transition-transform [&>*]:duration-150 [&>*]:[transform-box:fill-box] hover:[&>*]:scale-125 focus-visible:[&>*]:scale-125"
      onPointerEnter={() => onShow(true)}
      onPointerLeave={() => onShow(false)}
      onFocus={() => onShow(true)}
      onBlur={() => onShow(false)}
      onClick={() => onShow(true)}
      onKeyDown={step}
    >
      <circle r={14} fill="transparent" />
      {children}
    </g>
  );
}

export type Tip = { x: number; y: number; title: string; lines: string[] } | null;

export function Tooltip({ tip, width }: { tip: Tip; width: number }) {
  if (!tip) return null;
  const right = tip.x > width - 200;
  return (
    <div
      role="status"
      className="pointer-events-none absolute z-10 w-max max-w-[15rem] rounded-xl border border-line-strong bg-raised/95 px-3 py-2 text-xs leading-snug shadow-[0_12px_32px_rgb(0_0_0/0.45)] backdrop-blur-md"
      style={{ left: right ? undefined : tip.x + 14, right: right ? width - tip.x + 14 : undefined, top: Math.max(0, tip.y - 28) }}
    >
      <p className="font-medium">{tip.title}</p>
      {tip.lines.map((l) => (
        <p key={l} className="mt-0.5 text-muted">{l}</p>
      ))}
    </div>
  );
}

export function LegendItem({ shape, style, color, children }: { shape: Shape; style?: Style; color: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <svg width="22" height="22" viewBox="-11 -11 22 22" aria-hidden="true">
        <Marker shape={shape} style={style} color={color} r={style === "ringed" ? 4.5 : 5} />
      </svg>
      <span>{children}</span>
    </li>
  );
}

export function Toggle<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <span role="group" aria-label={label} className="inline-flex rounded-full border border-line p-0.5">
      {options.map(([v, name]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className="min-h-11 rounded-full px-3.5 text-sm text-muted transition aria-pressed:bg-raised aria-pressed:text-fg active:scale-[0.97]"
        >
          {name}
        </button>
      ))}
    </span>
  );
}

export function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <table className="w-full min-w-[28rem] border-collapse text-left">
      <thead>
        <tr>{head.map((h) => <th key={h} scope="col" className="border-b border-line py-2 pr-4 font-medium">{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>{r.map((c, j) => <td key={j} className="border-b border-line/60 py-1.5 pr-4 text-fg/90">{c}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}
