// Level, XP, badges, streaks and quests done, for both players.
import { useState } from 'react';
import { Avatar } from '../components/Avatar';
import { PaperCard } from '../components/PaperCard';
import { BADGES } from '../badges';
import { useData } from '../data';
import { prettyDay, dayKey } from '../dates';
import { dailyStreak, involves, levelFor, totalXp, videoStreak, XP_PER_LEVEL, LEVEL_NAMES } from '../xp';

export default function PlayerCard() {
  const d = useData();
  const players = [d.me, d.other].filter(Boolean) as NonNullable<typeof d.other>[];
  const [who, setWho] = useState(d.me.user_id);
  const p = players.find((x) => x.user_id === who) ?? d.me;
  const xp = totalXp(d.completions, p.user_id);
  const lvl = levelFor(xp);
  const ds = dailyStreak(d.completions, p.user_id, d.today);
  const vs = videoStreak(d.completions, p.user_id, d.today);
  const mine = d.completions.filter((c) => involves(c, p.user_id));
  const earned = new Map(d.badges.filter((b) => b.user_id === p.user_id).map((b) => [b.badge_id, b.earned_at]));

  return (
    <>
      <div className="page-head"><h1>Player card</h1></div>
      <div className="tabs" style={{ marginBottom: 14 }}>
        {players.map((x) => <button key={x.user_id} className={`tab ${x.user_id === p.user_id ? 'on' : ''}`} onClick={() => setWho(x.user_id)}>{x.display_name}</button>)}
      </div>
      <div className="stack">
        <PaperCard tone="lime" tape="both" tilt="r">
          <div className="row">
            <Avatar m={p} size={64} />
            <div className="grow">
              <div className="kicker">Level {lvl.index + 1} of {LEVEL_NAMES.length}</div>
              <h1 style={{ color: 'var(--ink)', margin: 0 }}>{lvl.name}</h1>
              <div className="small">{p.display_name} · {xp.toLocaleString()} XP</div>
            </div>
          </div>
          <div className="bar" style={{ marginTop: 12, height: 12 }}><i style={{ width: `${lvl.progress * 100}%` }} /></div>
          <div className="small" style={{ marginTop: 4 }}>
            {lvl.toNext ? `${lvl.toNext} XP to ${LEVEL_NAMES[lvl.index + 1]} (every ${XP_PER_LEVEL} XP is a level)` : 'Top of the leaderboard. One in a Million.'}
          </div>
        </PaperCard>

        <div className="grid2">
          <PaperCard><div className="kicker">Daily streak</div><div className="big-num">🔥 {ds.current}</div><div className="small muted">best {ds.best}</div></PaperCard>
          <PaperCard><div className="kicker">Video streak</div><div className="big-num">🎬 {vs.current}</div><div className="small muted">best {vs.best}</div></PaperCard>
          <PaperCard><div className="kicker">Quests logged</div><div className="big-num">{mine.length}</div></PaperCard>
          <PaperCard><div className="kicker">Badges</div><div className="big-num">{earned.size}/{BADGES.length}</div></PaperCard>
        </div>

        <PaperCard tape="c">
          <h2>Badges</h2>
          <div className="grid2" style={{ marginTop: 8 }}>
            {BADGES.map((b) => {
              const at = earned.get(b.id);
              return (
                <div key={b.id} className="row" style={{ opacity: at ? 1 : 0.35, alignItems: 'flex-start' }}>
                  <span style={{ fontSize: 28, filter: at ? undefined : 'grayscale(1)' }}>{b.emoji}</span>
                  <div>
                    <b>{b.name}</b>
                    <div className="small">{b.description}</div>
                    {at && <div className="small muted">{prettyDay(dayKey(at))}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </PaperCard>
      </div>
    </>
  );
}
