import { shotKind, type Quest } from '../quests';
import { countFor, questDone } from '../phases';
import { useData } from '../data';
import { canLog } from '../xp';
import { PaperCard } from './PaperCard';

const PROOF_ICON: Record<string, string> = { link: '🔗', screenshot: '📸', number: '#', cost: '$' };
const TYPE_LABEL: Record<Quest['type'], string> = {
  one: 'One time', count: 'Count', repeat: 'Repeatable', daily: 'Daily', weekly: 'Weekly', gate: 'Boss',
};

export function QuestCard({ q, onOpen }: { q: Quest; onOpen: (q: Quest) => void }) {
  const { completions, me, today } = useData();
  const done = questDone(q, completions);
  const n = countFor(q.id, completions);
  const avail = canLog(q, completions, me.user_id, today);
  const mineCount = completions.filter((c) => c.quest_id === q.id && c.user_id === me.user_id).length;

  return (
    <PaperCard tone={q.type === 'gate' ? 'lime' : 'cream'} className={`quest ${done ? 'done' : ''}`} onClick={() => onOpen(q)}>
      <div className="grow">
        <div className="row wrap" style={{ gap: 5, marginBottom: 6 }}>
          <span className="chip dark">{shotKind(q)}</span>
          <span className="chip">{TYPE_LABEL[q.type]}</span>
          {q.required && <span className="chip pink">Required</span>}
          {!avail.ok && <span className="chip lime">{avail.reason}</span>}
        </div>
        <h3>{q.title}</h3>
        <p className="small muted" style={{ marginBottom: 6 }}>{q.description}</p>
        {q.type === 'count' && (
          <div className="row" style={{ gap: 8 }}>
            <div className="bar grow"><i style={{ width: `${Math.min(100, (n / (q.target ?? 1)) * 100)}%` }} /></div>
            <span className="small">{n}/{q.target}</span>
          </div>
        )}
        <div className="row small" style={{ gap: 10, marginTop: 6, opacity: 0.8 }}>
          <span>{q.owner === 'Both' ? '👥 Both' : `👤 ${q.owner}`}</span>
          {q.proof.length > 0 && <span>Proof: {q.proof.map((p) => PROOF_ICON[p]).join(' ')}</span>}
          {(q.type === 'repeat' || q.type === 'daily') && n > 0 && <span>Logged {n}× ({mineCount} by you)</span>}
        </div>
      </div>
      <div className="xp">{q.xp}<small>{q.type === 'count' ? 'XP each' : 'XP'}</small></div>
    </PaperCard>
  );
}
