"use client";

import { scaleLinear } from "d3-scale";
import { pm, type Leaf } from "@/lib/data";
import { useWidth } from "./chart";

export type Row = { label: string; diff: Leaf; err: Leaf; hatched?: boolean };

// Hardest-20 minus all-particle modelling uncertainty, one bar per row: left of zero means lower for
// the hardest-20 set-up (amber), right means higher (blue). Whiskers are one standard deviation.
export function GapChart({ rows, label, domain = [-10, 6] }: { rows: Row[]; label: string; domain?: [number, number] }) {
  const [ref, width] = useWidth(560);
  const narrow = width < 520;
  // a phone has no room for a label column, so each label sits above its bar
  const lab = narrow ? 4 : 190;
  const rowH = narrow ? 46 : 30;
  const height = rows.length * rowH + 34;
  const x = scaleLinear().domain(domain).range([lab, width - 12]);
  const ticks = x.ticks(narrow ? 4 : 6);

  return (
    <div ref={ref}>
      <svg width={width} height={height} role="img" aria-label={label} className="block overflow-visible">
        <defs>
          <pattern id="gap-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="5" height="5" fill="var(--c20)" fillOpacity={0.35} />
            <line y2="5" stroke="var(--bg)" strokeWidth={2} />
          </pattern>
        </defs>
        <g className="font-mono" fontSize={10.5} fill="var(--faint)">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={0} y2={height - 24} stroke={t ? "var(--line)" : "var(--line-strong)"} />
              <text x={x(t)} y={height - 8} textAnchor="middle" data-nocheck="">{t}</text>
            </g>
          ))}
        </g>
        {rows.map((r, i) => {
          const y = narrow ? i * rowH + 31 : i * rowH + rowH / 2;
          const lower = r.diff.v < 0;
          const color = lower ? "var(--c20)" : "var(--all)";
          return (
            <g key={r.label}>
              <title>{`${r.label}: ${pm(r.diff, r.err)} points`}</title>
              <text x={narrow ? 0 : lab - 12} y={narrow ? y - 15 : y} dy={narrow ? 0 : "0.32em"} textAnchor={narrow ? "start" : "end"} fontSize={12} fill="var(--muted)">{r.label}</text>
              <rect
                x={Math.min(x(0), x(r.diff.v))} y={y - 7} height={14} rx={3}
                width={Math.max(1, Math.abs(x(r.diff.v) - x(0)))}
                fill={r.hatched ? "url(#gap-hatch)" : color} fillOpacity={r.hatched ? 1 : 0.85}
              />
              <path d={`M${x(r.diff.v - r.err.v)},${y}H${x(r.diff.v + r.err.v)}M${x(r.diff.v - r.err.v)},${y - 4}v8M${x(r.diff.v + r.err.v)},${y - 4}v8`} stroke="var(--fg)" strokeOpacity={0.55} strokeWidth={1.2} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
