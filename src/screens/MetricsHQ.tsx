// Weekly entry for the six metrics, charts over time, gate status and overrides.
import { useState } from 'react';
import * as api from '../api';
import { celebrate } from '../components/Celebrate';
import { GateRings } from '../components/GateRing';
import { LineChart } from '../components/LineChart';
import { PaperCard } from '../components/PaperCard';
import { useData } from '../data';
import { dayKey, prettyDay, weekStart } from '../dates';
import { PHASES, unlocked } from '../phases';
import { QUEST_BY_ID } from '../quests';
import type { MetricsRow } from '../types';
import { questXp } from '../xp';

type Key = 'day7_return_pct' | 'shares_per_round' | 'from_shares_pct' | 'daily_players' | 'active_groups' | 'video_views';
const FIELDS: { key: Key; label: string; hint: string; target?: number; step: string }[] = [
  { key: 'day7_return_pct', label: 'Day 7 return %', hint: 'New players back on day 7', target: 20, step: '0.1' },
  { key: 'shares_per_round', label: 'Shares per round', hint: '0.33 = 1 share per 3 rounds', target: 1 / 3, step: '0.01' },
  { key: 'from_shares_pct', label: 'New from shares %', hint: 'New players from a shared link', target: 50, step: '0.1' },
  { key: 'daily_players', label: 'Avg daily players', hint: 'This week\'s average', step: '1' },
  { key: 'active_groups', label: 'Active friend groups', hint: 'Groups that played this week', step: '1' },
  { key: 'video_views', label: 'Video views', hint: 'All videos, this week', step: '1' },
];

export default function MetricsHQ() {
  const d = useData();
  const thisWeek = weekStart(d.today);
  const [week, setWeek] = useState(thisWeek);
  const existing = d.metrics.find((m) => m.week_start === week);
  const [vals, setVals] = useState<Record<string, string>>(() => fill(existing));
  const [note, setNote] = useState(existing?.note ?? '');
  const [busy, setBusy] = useState(false);
  const [overridePhase, setOverridePhase] = useState<number | null>(null);
  const [reason, setReason] = useState('');

  function pickWeek(w: string) {
    const ws = weekStart(w);
    setWeek(ws);
    const e = d.metrics.find((m) => m.week_start === ws);
    setVals(fill(e));
    setNote(e?.note ?? '');
  }

  async function save() {
    setBusy(true);
    try {
      const row: Record<string, unknown> = { week_start: week, note: note.trim() || null, entered_by: d.me.user_id };
      for (const f of FIELDS) row[f.key] = vals[f.key] === '' || vals[f.key] == null ? null : Number(vals[f.key]);
      await api.saveMetrics(row as Omit<MetricsRow, 'id' | 'created_at'>);
      // Entering the week's metrics is itself a weekly quest.
      const q = QUEST_BY_ID.any_weekly_metrics;
      const ws = weekStart(d.today);
      const already = d.completions.some((c) => c.quest_id === q.id && dayKey(c.completed_at) >= ws);
      if (!already) {
        const xp = questXp(q, d.today, d.majorSet).total;
        await api.addCompletion({
          quest_id: q.id, phase: d.phase, user_id: d.me.user_id, together: false, xp, proof_link: null,
          proof_image_path: null, proof_number: row.daily_players as number | null, cost_usd: null, note: `Metrics for week of ${prettyDay(week)}`,
        });
        celebrate(xp, 'Weekly metrics');
      } else d.toast('Metrics saved');
      await d.reload();
    } catch (e) { d.toast((e as Error).message); }
    setBusy(false);
  }

  async function override() {
    if (overridePhase == null || !reason.trim()) return;
    await api.addOverride({ phase: overridePhase, reason: reason.trim(), user_id: d.me.user_id });
    setOverridePhase(null);
    setReason('');
    await d.reload();
    d.toast(`Hole ${overridePhase} gate overridden`);
  }

  const hist = d.metrics;
  const idx = (w: string) => hist.findIndex((m) => m.week_start === w);

  return (
    <>
      <div className="page-head"><h1>Metrics HQ</h1><span className="kicker">Weekly</span></div>
      <div className="stack">
        <PaperCard tape="both">
          <div className="row between"><h2>Week of {prettyDay(week)}</h2>{existing && <span className="chip">Editing</span>}</div>
          <label className="field"><span>Week</span>
            <input className="input" type="date" value={week} max={thisWeek} onChange={(e) => e.target.value && pickWeek(e.target.value)} />
          </label>
          <div className="grid2">
            {FIELDS.map((f) => (
              <label className="field" key={f.key}><span>{f.label}</span>
                <input className="input" type="number" inputMode="decimal" step={f.step} value={vals[f.key] ?? ''}
                  onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} />
                <span className="small muted" style={{ textTransform: 'none', letterSpacing: 0 }}>{f.hint}</span>
              </label>
            ))}
          </div>
          <label className="field"><span>Note (optional)</span>
            <textarea className="input" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <button className="btn huge block" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save week'}</button>
        </PaperCard>

        <h2 style={{ color: 'var(--lime)', marginTop: 24 }}>Gates</h2>
        {PHASES.map((p, i) => {
          const g = d.gates[i];
          return (
            <PaperCard key={p.num} tone={g.cleared ? 'lime' : 'cream'} style={{ opacity: unlocked(p.num, d.gates) ? 1 : 0.6 }}>
              <div className="row between"><h3>Hole {p.num}: {p.name}</h3><span className="chip">{g.cleared ? 'Cleared' : 'Open'}</span></div>
              <GateRings g={g} size={72} />
              {g.overridden ? (
                <p className="hand" style={{ marginTop: 8 }}>Overridden by {d.memberById(g.overridden.user_id)?.display_name}: {g.overridden.reason}</p>
              ) : overridePhase === p.num ? (
                <div style={{ marginTop: 10 }}>
                  <textarea className="input" placeholder="Why? For example, the target turned out to be wrong." value={reason} onChange={(e) => setReason(e.target.value)} />
                  <div className="row" style={{ marginTop: 8 }}>
                    <button className="btn small pink" disabled={!reason.trim()} onClick={override}>Override gate</button>
                    <button className="btn small ghost" onClick={() => setOverridePhase(null)}>Cancel</button>
                  </div>
                </div>
              ) : !g.cleared && (
                <button className="linkbtn" style={{ marginTop: 8 }} onClick={() => setOverridePhase(p.num)}>Override with a reason</button>
              )}
            </PaperCard>
          );
        })}

        <h2 style={{ color: 'var(--lime)', marginTop: 24 }}>Trends</h2>
        {FIELDS.map((f) => (
          <PaperCard key={f.key}>
            <div className="row between"><h3>{f.label}</h3>
              <span className="big-num" style={{ fontSize: 22 }}>{fmtLatest(hist.at(-1)?.[f.key])}</span></div>
            <LineChart
              height={140}
              series={[{ name: f.label, color: '#0A3A14', points: hist.map((m) => ({ x: idx(m.week_start), y: m[f.key] == null ? null : Number(m[f.key]) })) }]}
              xLabels={(x) => (hist[x] ? prettyDay(hist[x].week_start) : '')}
              target={f.target ? { y: f.target, label: `goal ${f.target < 1 ? f.target.toFixed(2) : f.target}` } : undefined}
            />
          </PaperCard>
        ))}
      </div>
    </>
  );
}

function fill(m?: MetricsRow): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of FIELDS) out[f.key] = m?.[f.key] == null ? '' : String(m[f.key]);
  return out;
}
function fmtLatest(v: number | null | undefined) {
  if (v == null) return '·';
  const n = Number(v);
  return n < 10 && n % 1 ? n.toFixed(2) : n.toLocaleString();
}
