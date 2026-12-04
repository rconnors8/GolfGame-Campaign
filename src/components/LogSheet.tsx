// The bottom sheet for logging a quest: proof fields, a big Done button, confetti and XP.
import { useState } from 'react';
import * as api from '../api';
import { celebrate } from './Celebrate';
import { GateRings } from './GateRing';
import { useData } from '../data';
import { countFor, phaseOf, type PhaseNum } from '../phases';
import { shotKind, type Quest } from '../quests';
import { canLog, questXp } from '../xp';

const EXPENSE_CATEGORY: Record<string, string> = {
  any_paid_creator: 'Creators', h2_creator_posts: 'Creators', h3_paid_boost: 'Boosts',
};

export function LogSheet({ quest: q, onClose }: { quest: Quest; onClose: () => void }) {
  const d = useData();
  const [link, setLink] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [number, setNumber] = useState('');
  const [cost, setCost] = useState('');
  const [payee, setPayee] = useState('');
  const [note, setNote] = useState('');
  const [together, setTogether] = useState(!!q.together);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const avail = canLog(q, d.completions, d.me.user_id, d.today);
  const xp = questXp(q, d.today, d.majorSet);
  const phaseNum = (q.phase === 0 ? d.phase : q.phase) as PhaseNum;
  const gate = q.type === 'gate' ? d.gates[phaseNum - 1] : null;
  const has = (k: string) => q.proof.includes(k as never);

  const filled = {
    link: link.trim() !== '', screenshot: file != null, number: number.trim() !== '', cost: cost.trim() !== '' && Number(cost) > 0,
  };

  function validate(): string | null {
    if (q.type === 'gate') return gate?.cleared ? null : 'The green isn\'t reached yet.';
    if (q.id === 'any_retro' && !note.trim()) return 'Write what worked and what to change.';
    if (q.id === 'h2_ambassadors' && !note.trim()) return 'Add the ambassador\'s name and group in the note.';
    for (const k of q.mustHave ?? []) if (!filled[k]) return `Add the ${k === 'cost' ? 'cost' : k}.`;
    if (q.proof.length && !q.proof.some((k) => filled[k])) return 'Add at least one proof.';
    if (filled.link && !/^https?:\/\//i.test(link.trim())) return 'Links should start with https://';
    if (number && Number.isNaN(Number(number))) return 'That number doesn\'t look right.';
    return null;
  }

  async function done() {
    const v = validate();
    if (v) { setErr(v); return; }
    setBusy(true);
    setErr(null);
    try {
      const imagePath = file ? await api.uploadProof(file, d.me.user_id) : null;
      const costNum = filled.cost ? Number(cost) : null;
      const c = await api.addCompletion({
        quest_id: q.id, phase: phaseNum, user_id: d.me.user_id, together, xp: xp.total,
        proof_link: filled.link ? link.trim() : null, proof_image_path: imagePath,
        proof_number: filled.number ? Number(number) : null, cost_usd: costNum, note: note.trim() || null,
      });
      if (costNum) {
        await api.addExpense({
          completion_id: c.id, category: EXPENSE_CATEGORY[q.id] ?? q.category, payee: payee.trim() || null,
          amount_usd: costNum, new_players: q.numberLabel === 'new players' && filled.number ? Number(number) : null,
          receipt_path: imagePath, paid_by: d.me.user_id,
        });
      }
      const bonus = [xp.earlyBonus && 'early +50%', xp.major && 'Major day ×2', together && 'split'].filter(Boolean).join(' · ');
      celebrate(together ? Math.round(xp.total / 2) : xp.total, bonus);
      await d.reload();
      onClose();
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  const n = countFor(q.id, d.completions);

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-label={`Log ${q.title}`}>
        <div className="grab" />
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <div className="grow">
            <div className="kicker">{shotKind(q)} · {q.category}{q.type === 'count' ? ` · ${n}/${q.target}` : ''}</div>
            <h2 style={{ marginTop: 2 }}>{q.title}</h2>
          </div>
          <button className="linkbtn" onClick={onClose} aria-label="Close" style={{ fontSize: 26, textDecoration: 'none' }}>×</button>
        </div>
        <p className="small muted">{q.description}</p>

        {gate && (
          <div style={{ margin: '12px 0' }}>
            <p className="small"><b>{phaseOf(phaseNum).gateText}</b></p>
            <GateRings g={gate} size={84} />
            {gate.overridden && <p className="hand" style={{ marginTop: 8 }}>Overridden: {gate.overridden.reason}</p>}
          </div>
        )}

        {!avail.ok ? (
          <p className="hand" style={{ margin: '14px 0' }}>{avail.reason}. Nice shot.</p>
        ) : (
          <div style={{ marginTop: 12 }}>
            {has('link') && (
              <label className="field"><span>Link</span>
                <input className="input" type="url" inputMode="url" placeholder="https://" value={link} onChange={(e) => setLink(e.target.value)} />
              </label>
            )}
            {has('screenshot') && (
              <label className="field"><span>Screenshot</span>
                <input className="input" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </label>
            )}
            {(has('number') || q.numberLabel) && (
              <label className="field"><span>{q.numberLabel ?? 'Number'}{!has('number') ? ' (optional, add later)' : ''}</span>
                <input className="input" type="number" inputMode="decimal" value={number} onChange={(e) => setNumber(e.target.value)} />
              </label>
            )}
            {has('cost') && (
              <div className="grid2">
                <label className="field"><span>Cost ($)</span>
                  <input className="input" type="number" inputMode="decimal" min="0" step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} />
                </label>
                {q.payee && (
                  <label className="field"><span>Payee</span>
                    <input className="input" value={payee} onChange={(e) => setPayee(e.target.value)} placeholder="@handle" />
                  </label>
                )}
              </div>
            )}
            <label className="field"><span>Note{q.id === 'any_retro' || q.id === 'h2_ambassadors' ? '' : ' (optional)'}</span>
              <textarea className="input" value={note} onChange={(e) => setNote(e.target.value)}
                placeholder={q.id === 'h2_ambassadors' ? 'Name, group' : q.id === 'any_retro' ? 'What worked, what to change' : ''} />
            </label>
            {q.type !== 'gate' && (
              <label className="toggle" style={{ marginBottom: 14 }}>
                <input type="checkbox" checked={together} onChange={(e) => setTogether(e.target.checked)} />
                Together (split XP with {d.other?.display_name ?? 'partner'})
              </label>
            )}
            {err && <p className="error">{err}</p>}
            <button className="btn huge block" disabled={busy || (gate != null && !gate.cleared)} onClick={done}>
              {busy ? 'Saving…' : q.type === 'gate' ? `Claim ${xp.total} XP` : `Done · +${xp.total} XP`}
            </button>
            <p className="small muted" style={{ textAlign: 'center', marginTop: 8 }}>
              {xp.earlyBonus && 'Early bird +50%. '}{xp.major && 'Major day: double XP. '}
            </p>
          </div>
        )}
      </div>
    </>
  );
}
