// A small dependency free SVG line chart.

export interface Series {
  name: string;
  color: string;
  points: { x: number; y: number | null }[];
  dashed?: boolean;
  dots?: boolean;
}

interface Props {
  series: Series[];
  height?: number;
  xLabels?: (x: number) => string;
  yFormat?: (y: number) => string;
  target?: { y: number; label: string };
  xTicks?: number[];
}

export function LineChart({ series, height = 170, xLabels, yFormat = (y) => fmt(y), target, xTicks }: Props) {
  const W = 340, H = height, L = 38, R = 10, T = 10, B = 22;
  const all = series.flatMap((s) => s.points).filter((p) => p.y != null) as { x: number; y: number }[];
  if (!all.length) return <div className="empty">No data yet</div>;
  const xs = all.map((p) => p.x);
  const minX = Math.min(...xs), maxX = Math.max(...xs, minX + 1);
  const maxY = Math.max(...all.map((p) => p.y), target?.y ?? 0) * 1.1 || 1;
  const sx = (x: number) => L + ((x - minX) / (maxX - minX)) * (W - L - R);
  const sy = (y: number) => T + (1 - y / maxY) * (H - T - B);
  const ticks = [...new Set(xTicks ?? [minX, Math.round((minX + maxX) / 2), maxX])];

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img">
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={L} x2={W - R} y1={sy(maxY * f)} y2={sy(maxY * f)} stroke="currentColor" opacity={0.1} />
            <text className="axis" x={L - 6} y={sy(maxY * f)} textAnchor="end" dominantBaseline="central">{yFormat(maxY * f)}</text>
          </g>
        ))}
        {ticks.map((x) => (
          <text key={x} className="axis" x={sx(x)} y={H - 6} textAnchor="middle">{xLabels ? xLabels(x) : x}</text>
        ))}
        {target && (
          <g>
            <line x1={L} x2={W - R} y1={sy(target.y)} y2={sy(target.y)} stroke="#F26D7D" strokeDasharray="4 4" strokeWidth={1.5} />
            <text className="axis" x={W - R} y={sy(target.y) - 5} textAnchor="end" style={{ fill: '#c2424f', opacity: 1 }}>{target.label}</text>
          </g>
        )}
        {series.map((s) => {
          const pts = s.points.filter((p) => p.y != null) as { x: number; y: number }[];
          const d = pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join('');
          return (
            <g key={s.name}>
              <path d={d} fill="none" stroke={s.color} strokeWidth={2.5} strokeDasharray={s.dashed ? '6 5' : undefined} strokeLinejoin="round" strokeLinecap="round" />
              {(s.dots ?? pts.length < 30) && pts.map((p) => <circle key={p.x} cx={sx(p.x)} cy={sy(p.y)} r={3.5} fill={s.color} />)}
            </g>
          );
        })}
      </svg>
      {series.length > 1 && (
        <div className="row wrap small" style={{ gap: 14, marginTop: 4 }}>
          {series.map((s) => <span key={s.name} className="row" style={{ gap: 5 }}><i className="dot" style={{ background: s.color }} />{s.name}</span>)}
        </div>
      )}
    </div>
  );
}

function fmt(y: number): string {
  if (y >= 1000) return `${Math.round(y / 100) / 10}k`;
  if (y >= 10) return `${Math.round(y)}`;
  return `${Math.round(y * 100) / 100}`;
}
