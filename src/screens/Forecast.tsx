// The simulator: a weekly growth model with sliders prefilled from the latest metrics entry.
import { useMemo, useState } from 'react';
import { LineChart } from '../components/LineChart';
import { PaperCard } from '../components/PaperCard';
import { useData } from '../data';
import { prettyDay, addDays } from '../dates';
import { paidPerWeek, runForecast, sensitivity, viralFactor, WEEKS, type ForecastInputs, type SliderKey } from '../forecast';

const SLIDER_META: Record<SliderKey, { label: string; min: number; max: number; step: number; fmt: (v: number) => string }> = {
  seeded: { label: 'Seeded new players / week', min: 0, max: 1000, step: 5, fmt: (v) => `${Math.round(v)}` },
  sharesPerRound: { label: 'Shares per round', min: 0, max: 1.5, step: 0.01, fmt: (v) => v.toFixed(2) },
  clicksPerShare: { label: 'Clicks per share', min: 0, max: 5, step: 0.05, fmt: (v) => v.toFixed(2) },
  conversion: { label: 'Click to new player', min: 0, max: 1, step: 0.01, fmt: (v) => `${Math.round(v * 100)}%` },
  retention: { label: 'Day 7 return (weekly retention)', min: 0, max: 0.95, step: 0.01, fmt: (v) => `${Math.round(v * 100)}%` },
  paidSpend: { label: 'Paid spend / week', min: 0, max: 2000, step: 10, fmt: (v) => `$${Math.round(v)}` },
};

export default function Forecast() {
  const d = useData();
  const latest = d.metrics.at(-1);
  const initial: ForecastInputs = {
    startDaily: Number(latest?.daily_players ?? 50),
    seeded: 60,
    sharesPerRound: Number(latest?.shares_per_round ?? 0.15),
    clicksPerShare: 0.6,
    conversion: 0.25,
    retention: latest?.day7_return_pct != null ? Number(latest.day7_return_pct) / 100 : 0.15,
    paidSpend: 0,
    costPerPlayer: 1.5,
  };
  const [inp, setInp] = useState<ForecastInputs>(initial);
  const set = (k: keyof ForecastInputs, v: number) => setInp({ ...inp, [k]: v });

  const run = useMemo(() => runForecast(inp), [inp]);
  const sens = useMemo(() => sensitivity(inp), [inp]);
  const vf = viralFactor(inp);
  const top = sens[0];

  // Real weekly daily players line up so the latest entry is week 0.
  const hist = d.metrics.filter((m) => m.daily_players != null);
  const real = hist.map((m, i) => ({ x: i - (hist.length - 1), y: Number(m.daily_players) }));
  const startWeek = latest?.week_start;
  const label = (x: number) => (startWeek ? prettyDay(addDays(startWeek, x * 7)) : `wk ${x}`);
  const minX = real.length ? real[0].x : 0;

  return (
    <>
      <div className="page-head"><h1>Forecast</h1><span className="kicker">{WEEKS} weeks</span></div>
      <div className="stack">
        <PaperCard tone="lime" tape="both">
          <div className="row between" style={{ alignItems: 'flex-start' }}>
            <div>
              <div className="kicker">Week {WEEKS} daily players</div>
              <div className="big-num" style={{ fontSize: 44 }}>{Math.round(run[WEEKS].dailyPlayers).toLocaleString()}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="kicker">Viral factor</div>
              <div className="big-num" style={{ fontSize: 44, color: vf >= 1 ? '#0a7a2a' : '#c2424f' }}>{vf.toFixed(2)}</div>
            </div>
          </div>
          <p className="small" style={{ marginTop: 4 }}>
            {vf >= 1
              ? 'Above 1: every player brings in more than one new player a week through shares. The game grows on its own.'
              : 'Below 1: shares alone won\'t keep growth going. Seeding and paid have to fill the gap.'}
          </p>
          <LineChart
            height={190}
            xTicks={[minX, Math.round((minX + WEEKS) / 2), WEEKS]}
            xLabels={label}
            series={[
              { name: 'Projected', color: '#0A3A14', dashed: true, dots: false, points: run.map((w) => ({ x: w.week, y: w.dailyPlayers })) },
              { name: 'Real', color: '#c2424f', points: real },
            ]}
          />
        </PaperCard>

        <PaperCard tone="forest">
          <div className="kicker" style={{ color: 'var(--lime)' }}>The number that matters most</div>
          <h2 style={{ marginTop: 4 }}>{SLIDER_META[top.key].label}</h2>
          <p className="small">A 10% nudge adds <b>{fmtDelta(top.delta)}</b> daily players by week {WEEKS}.</p>
          {sens.map((s) => (
            <div key={s.key} className="row" style={{ gap: 8, marginTop: 6 }}>
              <span className="small grow">{SLIDER_META[s.key].label}</span>
              <div className="bar" style={{ width: 110 }}><i style={{ width: `${top.delta > 0 ? Math.max(0, (s.delta / top.delta) * 100) : 0}%` }} /></div>
              <span className="small num" style={{ width: 48 }}>+{fmtDelta(s.delta)}</span>
            </div>
          ))}
        </PaperCard>

        <PaperCard tape="r">
          <h2>Dials</h2>
          <label className="field"><span>Daily players now: {Math.round(inp.startDaily)}</span>
            <input type="range" min={0} max={5000} step={5} value={inp.startDaily} onChange={(e) => set('startDaily', Number(e.target.value))} />
          </label>
          {(Object.keys(SLIDER_META) as SliderKey[]).map((k) => {
            const m = SLIDER_META[k];
            return (
              <label className="field" key={k}>
                <span className="row between"><span>{m.label}</span><b>{m.fmt(inp[k])}</b></span>
                <input type="range" min={m.min} max={m.max} step={m.step} value={inp[k]} onChange={(e) => set(k, Number(e.target.value))} />
              </label>
            );
          })}
          <label className="field"><span className="row between"><span>Cost per paid new player</span><b>${inp.costPerPlayer.toFixed(2)}</b></span>
            <input type="range" min={0.1} max={10} step={0.05} value={inp.costPerPlayer} onChange={(e) => set('costPerPlayer', Number(e.target.value))} />
          </label>
          <p className="small muted">Paid new players per week: {Math.round(paidPerWeek(inp))}</p>
          <button className="btn ghost small" onClick={() => setInp(initial)}>Reset to latest metrics</button>
        </PaperCard>
      </div>
    </>
  );
}

function fmtDelta(v: number) {
  return Math.abs(v) < 10 ? v.toFixed(1) : Math.round(v).toLocaleString();
}
