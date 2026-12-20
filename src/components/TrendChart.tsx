"use client";
import { useId, useState } from "react";

type Series = { name: string; data: number[] };

function smooth(pts: [number, number][]) {
  if (pts.length < 2) return "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

export function TrendChart({ labels, series }: { labels: string[]; series: Series[] }) {
  const id = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);
  const W = 760, H = 280, L = 44, R = 30, T = 18, B = 34;
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, labels.length - 1);
  const y = (v: number) => T + (1 - v / 100) * (H - T - B);
  const lines = series.map((s) => s.data.map((v, i) => [x(i), y(v)] as [number, number]));
  const a = lines[0], b = lines[1];
  const active = hover ?? (a ? a.reduce((m, p, i) => (series[0].data[i] >= series[0].data[m] ? i : m), 0) : 0);
  const hasData = series.some((s) => s.data.some((v) => v > 0));
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full select-none" onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          setHover(Math.max(0, Math.min(labels.length - 1, Math.round(((px - L) / (W - L - R)) * (labels.length - 1)))));
        }}>
        <defs>
          <linearGradient id={`g${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#1a55ec" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#1a55ec" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 25, 50, 75, 100].map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#d9e0de" strokeDasharray="3 5" />
            <text x={L - 10} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#8a9390">{t}%</text>
          </g>
        ))}
        {labels.map((l, i) => (
          <text key={i} x={x(i)} y={H - 10} textAnchor="middle" fontSize="11" fill="#8a9390">{l}</text>
        ))}
        {b && <><path d={`${smooth(b)} L${b[b.length - 1][0]},${y(0)} L${b[0][0]},${y(0)} Z`} fill={`url(#g${id})`} /><path d={smooth(b)} fill="none" stroke="#1a55ec" strokeWidth="1.6" opacity="0.7" /></>}
        {a && <path d={smooth(a)} fill="none" stroke="#171f1d" strokeWidth="2" />}
        {hasData && a && (
          <g>
            <line x1={x(active)} x2={x(active)} y1={T} y2={H - B} stroke="#171f1d" strokeOpacity="0.15" />
            <circle cx={x(active)} cy={a[active][1]} r="4" fill="#171f1d" />
            {b && <circle cx={x(active)} cy={b[active][1]} r="4" fill="#1a55ec" />}
            <g transform={`translate(${Math.min(W - 70, Math.max(L, x(active) - 30))},${Math.max(0, a[active][1] - 32)})`}>
              <rect width="60" height="22" rx="11" fill="#171f1d" />
              <text x="30" y="15" textAnchor="middle" fontSize="11" fill="#fff">{Math.round(series[0].data[active])}%</text>
            </g>
          </g>
        )}
      </svg>
      {!hasData && <div className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted">Scores will appear here once work is graded.</div>}
    </div>
  );
}

export function ChartLegend({ series }: { series: Series[] }) {
  const colors = ["#171f1d", "#7fd0bf"];
  return (
    <div className="flex items-center gap-4 text-xs text-muted">
      {series.map((s, i) => (
        <span key={s.name} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: colors[i] }} />{s.name}</span>
      ))}
    </div>
  );
}
