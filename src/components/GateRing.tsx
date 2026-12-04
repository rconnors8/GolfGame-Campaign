import { formatGateValue, type GateStatus } from '../phases';

/** One progress ring for a gate condition. */
export function Ring({ progress, label, value, target, met, size = 92 }: {
  progress: number; label: string; value: string; target: string; met: boolean; size?: number;
}) {
  const r = size / 2 - 8;
  const circ = 2 * Math.PI * r;
  return (
    <div style={{ textAlign: 'center', width: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label={`${label}: ${value} of ${target}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(12,58,23,0.14)" strokeWidth="9" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={met ? '#0A3A14' : '#F26D7D'} strokeWidth="9"
          strokeLinecap="round" strokeDasharray={`${circ * progress} ${circ}`} transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dasharray 0.6s' }}
        />
        <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central"
          style={{ fontFamily: 'Anton, Impact', fontSize: size / 4.6, fill: '#0c3a17' }}>
          {met ? '✓' : value}
        </text>
      </svg>
      <div className="small" style={{ lineHeight: 1.15, marginTop: 2 }}>{label}</div>
      <div className="small muted">goal {target}</div>
    </div>
  );
}

/** All of a hole's gate rings, plus a ring for its required quests. */
export function GateRings({ g, size }: { g: GateStatus; size?: number }) {
  return (
    <div className="row wrap" style={{ justifyContent: 'space-around', gap: 14 }}>
      {g.rings.map((r) => (
        <Ring key={r.cond.id} size={size} progress={r.progress} met={r.met} label={r.cond.label}
          value={formatGateValue(r.value, r.cond.unit)} target={formatGateValue(r.cond.target, r.cond.unit)} />
      ))}
      <Ring size={size} progress={g.requiredTotal ? g.requiredDone / g.requiredTotal : 1} met={g.questsMet}
        label="Required quests" value={`${g.requiredDone}/${g.requiredTotal}`} target={`${g.requiredTotal}`} />
    </div>
  );
}
