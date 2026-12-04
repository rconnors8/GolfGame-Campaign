// Quests for a hole, grouped by category, with open / done / mine filters.
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LogSheet } from '../components/LogSheet';
import { QuestCard } from '../components/QuestCard';
import { useData } from '../data';
import { phaseOf, questDone, unlocked, type PhaseNum } from '../phases';
import { CATEGORIES, questsForPhase, type Quest } from '../quests';
import { canLog } from '../xp';

type Filter = 'open' | 'done' | 'mine' | 'all';

export default function QuestBoard() {
  const d = useData();
  const [params, setParams] = useSearchParams();
  const phaseNum = (Number(params.get('phase')) || d.phase) as PhaseNum;
  const phase = phaseOf(phaseNum);
  const [filter, setFilter] = useState<Filter>('open');
  const [open, setOpen] = useState<Quest | null>(null);
  const isOpen = unlocked(phaseNum, d.gates);

  const list = questsForPhase(phaseNum).filter((q) => {
    const done = questDone(q, d.completions);
    const avail = canLog(q, d.completions, d.me.user_id, d.today).ok;
    if (filter === 'open') return !done && (avail || q.type === 'gate');
    if (filter === 'done') return done || !avail;
    if (filter === 'mine') return q.owner === d.me.display_name || q.owner === 'Both';
    return true;
  });

  function openQuest(q: Quest) {
    if (!isOpen && q.phase !== 0) {
      d.toast(`Clear Hole ${phaseNum - 1} to unlock these`);
      return;
    }
    setOpen(q);
  }

  return (
    <>
      <div className="page-head">
        <div>
          <div className="kicker">{phase.start.slice(5).replace('-', '/')} to {phase.end.slice(5).replace('-', '/')}</div>
          <h1>Quests</h1>
        </div>
      </div>
      <div className="tabs" style={{ marginBottom: 8 }}>
        {([1, 2, 3] as const).map((n) => (
          <button key={n} className={`tab ${n === phaseNum ? 'on' : ''}`} onClick={() => setParams({ phase: String(n) })}>
            {unlocked(n, d.gates) ? '⛳' : '🔒'} Hole {n}
          </button>
        ))}
      </div>
      <div className="tabs" style={{ marginBottom: 14 }}>
        {(['open', 'done', 'mine', 'all'] as Filter[]).map((f) => (
          <button key={f} className={`tab ${f === filter ? 'on' : ''}`} onClick={() => setFilter(f)}>{f}</button>
        ))}
      </div>
      {!isOpen && <p className="hand" style={{ color: 'var(--pink)' }}>Locked. Clear Hole {phaseNum - 1} to tee off here. Dailies still count.</p>}

      {CATEGORIES.map((cat) => {
        const qs = list.filter((q) => q.category === cat)
          .sort((a, b) => Number(b.type === 'gate') - Number(a.type === 'gate') || Number(b.required) - Number(a.required) || b.xp - a.xp);
        if (!qs.length) return null;
        return (
          <section key={cat} style={{ marginBottom: 20 }}>
            <h2 style={{ color: 'var(--lime)' }}>{cat}</h2>
            <div className="stack">{qs.map((q) => <QuestCard key={q.id} q={q} onOpen={openQuest} />)}</div>
          </section>
        );
      })}
      {!list.length && <div className="empty" style={{ color: 'var(--cream)' }}>Nothing here. Try another filter.</div>}
      {open && <LogSheet quest={open} onClose={() => setOpen(null)} />}
    </>
  );
}
