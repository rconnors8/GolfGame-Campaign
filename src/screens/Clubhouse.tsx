// Home: this week's head to head, streaks, today's dailies, the current hole's gate and the latest activity.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as api from '../api';
import { Avatar } from '../components/Avatar';
import { GateRings } from '../components/GateRing';
import { LogSheet } from '../components/LogSheet';
import { PaperCard } from '../components/PaperCard';
import { useData } from '../data';
import { addDays, dayKey, weekStart } from '../dates';
import { phaseOf } from '../phases';
import { QUESTS, type Quest } from '../quests';
import { dailyStreak, levelFor, totalXp, videoStreak, weekXp } from '../xp';
import { FeedList } from './Activity';

export default function Clubhouse() {
  const d = useData();
  const [open, setOpen] = useState<Quest | null>(null);
  const nav = useNavigate();
  const players = [d.me, d.other].filter(Boolean) as NonNullable<typeof d.other>[];
  const week = players.map((p) => ({ p, xp: weekXp(d.completions, p.user_id, d.today) }));
  const lastWeekDay = addDays(weekStart(d.today), -1);
  const lastWeek = players.map((p) => ({ p, xp: weekXp(d.completions, p.user_id, lastWeekDay) }));
  const lastWinner = lastWeek.length === 2 && lastWeek[0].xp !== lastWeek[1].xp
    ? (lastWeek[0].xp > lastWeek[1].xp ? lastWeek[0] : lastWeek[1]) : null;
  const leader = week.length === 2 && week[0].xp !== week[1].xp ? (week[0].xp > week[1].xp ? week[0].p : week[1].p) : null;
  const myLevel = levelFor(totalXp(d.completions, d.me.user_id));
  const gate = d.gates[d.phase - 1];
  const phase = phaseOf(d.phase);
  const dailies = QUESTS.filter((q) => q.type === 'daily');
  const weeklies = QUESTS.filter((q) => q.type === 'weekly');
  const ws = weekStart(d.today);
  const majorThisWeek = d.majors.find((m) => m.week_start === ws);

  async function callMajor() {
    if (!confirm('Call today a Major? Double XP for both of you today. One per week.')) return;
    try {
      await api.callMajor({ day: d.today, week_start: ws, called_by: d.me.user_id });
      await d.reload();
      d.toast('Major day called: double XP today');
    } catch (e) { d.toast((e as Error).message); }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <div className="kicker">Hole {d.phase} · {phase.name}</div>
          <h1>Clubhouse</h1>
        </div>
        <Link to="/player" className="chip lime" style={{ textDecoration: 'none' }}>{myLevel.name}</Link>
      </div>

      <div className="stack">
        <PaperCard tone="lime" tape="both" tilt="l">
          <div className="row between"><h2>This week</h2><span className="kicker">Mon to Sun</span></div>
          <div className="versus" style={{ marginTop: 8 }}>
            {week.map((w, i) => (
              <div key={w.p.user_id} style={{ order: i === 0 ? 0 : 2 }}>
                <Avatar m={w.p} size={42} />
                <div className="score">{w.xp}</div>
                <div className="small">{w.p.display_name} {leader?.user_id === w.p.user_id && <span className="crown">👑</span>}</div>
              </div>
            ))}
            <div className="vs" style={{ order: 1 }}>VS</div>
          </div>
          <p className="hand" style={{ textAlign: 'center', marginTop: 10, marginBottom: 0 }}>
            {lastWinner ? `Last week: ${lastWinner.p.display_name} won with ${lastWinner.xp} XP` : 'Last week: all square'}
          </p>
        </PaperCard>

        <PaperCard tape="r">
          <div className="row between">
            <h2>Today's putts</h2>
            {majorThisWeek ? (
              <span className="chip gold">{majorThisWeek.day === d.today ? '🏆 Major day ×2' : `Major used (${d.memberById(majorThisWeek.called_by)?.display_name})`}</span>
            ) : (
              <button className="btn small pink" onClick={callMajor}>Call a Major</button>
            )}
          </div>
          {[...dailies, ...weeklies].map((q) => {
            const mineToday = d.completions.filter((c) => c.quest_id === q.id && c.user_id === d.me.user_id && dayKey(c.completed_at) === d.today).length;
            const doneThisWeek = q.type === 'weekly' && d.completions.some((c) => c.quest_id === q.id && dayKey(c.completed_at) >= ws);
            const on = q.type === 'weekly' ? doneThisWeek : mineToday > 0;
            const blocked = (q.maxPerDay && mineToday >= q.maxPerDay) || (q.type === 'weekly' && doneThisWeek);
            return (
              <div className="daily" key={q.id}>
                <button className={`check ${on ? 'on' : ''}`} onClick={() => (q.id === 'any_weekly_metrics' ? nav('/metrics') : !blocked && setOpen(q))}
                  aria-label={`Log ${q.title}`} disabled={!!blocked && q.id !== 'any_weekly_metrics'}>{on ? '✓' : '+'}</button>
                <div className="grow">
                  <div><b>{q.title}</b></div>
                  <div className="small muted">
                    {q.type === 'weekly' ? (doneThisWeek ? 'Done this week' : 'Once a week') : mineToday > 1 ? `${mineToday} today` : q.maxPerDay ? 'Once a day' : 'Each one counts'}
                  </div>
                </div>
                <div className="big-num" style={{ fontSize: 20 }}>{q.xp}<span className="small"> XP</span></div>
              </div>
            );
          })}
        </PaperCard>

        <PaperCard tone="forest">
          <h2>Streaks</h2>
          <div className="grid2" style={{ marginTop: 8 }}>
            {players.map((p) => {
              const ds = dailyStreak(d.completions, p.user_id, d.today);
              const vs = videoStreak(d.completions, p.user_id, d.today);
              return (
                <div key={p.user_id}>
                  <div className="row" style={{ gap: 6 }}><Avatar m={p} size={24} /><b>{p.display_name}</b></div>
                  <div className="row" style={{ gap: 14, marginTop: 6 }}>
                    <div><div className="big-num">🔥{ds.current}</div><div className="small muted">daily</div></div>
                    <div><div className="big-num">🎬{vs.current}</div><div className="small muted">video</div></div>
                  </div>
                  {!ds.doneToday && ds.current > 0 && <div className="small" style={{ color: 'var(--pink)' }}>Log a daily to keep it</div>}
                </div>
              );
            })}
          </div>
        </PaperCard>

        <PaperCard tape="c">
          <div className="row between"><h2>Hole {d.phase} green</h2><Link to="/course" className="small">Course map</Link></div>
          <p className="small muted">{phase.gateText}</p>
          <GateRings g={gate} size={86} />
          {gate.cleared && <p className="hand" style={{ textAlign: 'center' }}>Green reached! Claim the boss quest on the Quest board.</p>}
        </PaperCard>

        <PaperCard tape="l">
          <div className="row between"><h2>Latest</h2><Link to="/activity" className="small">All activity</Link></div>
          <FeedList limit={6} />
        </PaperCard>
      </div>
      {open && <LogSheet quest={open} onClose={() => setOpen(null)} />}
    </>
  );
}
