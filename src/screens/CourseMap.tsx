// Three holes drawn as a golf course. Locked holes are greyed out. Tap a hole to see its quests.
import { useNavigate } from 'react-router-dom';
import { GateRings } from '../components/GateRing';
import { PaperCard } from '../components/PaperCard';
import { useData } from '../data';
import { prettyDay } from '../dates';
import { PHASES, unlocked } from '../phases';

// Tee and green positions for each hole on a 360 × 640 map.
const HOLES = [
  { tee: [70, 590], green: [215, 470], bend: [95, 490] },
  { tee: [305, 380], green: [105, 245], bend: [320, 260] },
  { tee: [70, 150], green: [280, 70], bend: [70, 60] },
];

export default function CourseMap() {
  const d = useData();
  const nav = useNavigate();

  return (
    <>
      <div className="page-head"><h1>The Course</h1><span className="kicker">3 holes · Dec to Apr</span></div>
      <div className="paper forest course" style={{ padding: 8 }}>
        <svg viewBox="0 0 360 640" role="img" aria-label="Course map">
          <defs>
            <pattern id="mow" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
              <rect width="12" height="24" fill="rgba(181,240,42,0.05)" />
            </pattern>
          </defs>
          <rect width="360" height="640" fill="url(#mow)" />
          {/* trees */}
          {[[30, 60], [330, 160], [20, 330], [340, 560], [190, 610], [200, 150], [320, 40]].map(([x, y], i) => (
            <g key={i}><circle cx={x} cy={y} r="16" fill="#0f4a1c" /><circle cx={x - 6} cy={y - 5} r="9" fill="#1d6b2c" /></g>
          ))}
          {/* water */}
          <ellipse cx="190" cy="350" rx="44" ry="20" fill="#2c7fa3" opacity="0.7" />
          {HOLES.map((h, i) => {
            const p = PHASES[i];
            const g = d.gates[i];
            const open = unlocked(p.num, d.gates);
            const current = d.phase === p.num && !g.cleared;
            const path = `M${h.tee[0]},${h.tee[1]} Q${h.bend[0]},${h.bend[1]} ${h.green[0]},${h.green[1]}`;
            return (
              <g key={p.num} className={`hole-node ${open ? '' : 'locked'}`} opacity={open ? 1 : 0.35}
                onClick={() => nav(`/quests?phase=${p.num}`)}>
                <path d={path} stroke={open ? '#2f8a3a' : '#556'} strokeWidth="44" fill="none" strokeLinecap="round" />
                <path d={path} stroke="rgba(255,255,255,0.08)" strokeWidth="44" fill="none" strokeLinecap="round" strokeDasharray="10 14" />
                {/* tee box */}
                <rect x={h.tee[0] - 14} y={h.tee[1] - 9} width="28" height="18" rx="4" fill="#3c9a48" />
                {/* bunker */}
                <ellipse cx={(h.bend[0] + h.green[0]) / 2 + 20} cy={(h.bend[1] + h.green[1]) / 2 + 10} rx="16" ry="9" fill="#e9dca8" />
                {/* green */}
                <circle cx={h.green[0]} cy={h.green[1]} r="34" fill={g.cleared ? '#B5F02A' : open ? '#5fc04f' : '#667'} />
                <circle cx={h.green[0]} cy={h.green[1]} r="5" fill="#031406" />
                <line x1={h.green[0]} y1={h.green[1]} x2={h.green[0]} y2={h.green[1] - 46} stroke="#F4EFDF" strokeWidth="2.5" />
                <path d={`M${h.green[0]},${h.green[1] - 46} l22,7 l-22,7z`} fill={g.cleared ? '#B5F02A' : '#F26D7D'} />
                {current && <circle cx={h.tee[0]} cy={h.tee[1]} r="7" fill="#fff"><animate attributeName="r" values="6;9;6" dur="1.4s" repeatCount="indefinite" /></circle>}
                <text x={h.tee[0]} y={h.tee[1] + 30} textAnchor="middle" fill="#F4EFDF" style={{ fontFamily: 'Anton', fontSize: 20 }}>
                  {open ? `HOLE ${p.num}` : `🔒 HOLE ${p.num}`}
                </text>
                <text x={h.tee[0]} y={h.tee[1] + 46} textAnchor="middle" fill="#F4EFDF" opacity="0.7" style={{ fontSize: 12 }}>
                  {p.name}{g.cleared ? ' ✓' : ''}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="stack" style={{ marginTop: 16 }}>
        {PHASES.map((p, i) => {
          const g = d.gates[i];
          const open = unlocked(p.num, d.gates);
          return (
            <PaperCard key={p.num} tone={g.cleared ? 'lime' : 'cream'} tape={i % 2 ? 'r' : 'l'} style={{ opacity: open ? 1 : 0.6 }}>
              <div className="row between">
                <div>
                  <div className="kicker">{prettyDay(p.start)} to {prettyDay(p.end)}</div>
                  <h2>Hole {p.num}: {p.name}</h2>
                </div>
                <span className={`chip ${g.cleared ? 'dark' : open ? 'pink' : ''}`}>{g.cleared ? 'Cleared' : open ? 'In play' : 'Locked'}</span>
              </div>
              <p className="small muted">{p.gateText}</p>
              <GateRings g={g} size={76} />
              <button className="btn block" style={{ marginTop: 12 }} onClick={() => nav(`/quests?phase=${p.num}`)}>See quests</button>
            </PaperCard>
          );
        })}
      </div>
    </>
  );
}
