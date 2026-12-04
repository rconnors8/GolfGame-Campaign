// Total budget, spent, remaining, every expense, and cost per new player on paid quests.
import { useState } from 'react';
import * as api from '../api';
import { PaperCard } from '../components/PaperCard';
import { useData } from '../data';
import { dayKey, prettyDay } from '../dates';
import { QUEST_BY_ID } from '../quests';

const CATS = ['Creators', 'Boosts', 'Ads', 'Tools', 'Other'];
const money = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function Budget() {
  const d = useData();
  const spent = d.expenses.reduce((t, e) => t + Number(e.amount_usd), 0);
  const remaining = d.budget - spent;
  const [editing, setEditing] = useState(false);
  const [total, setTotal] = useState(String(d.budget));
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ category: 'Tools', payee: '', amount: '', newPlayers: '' });
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function saveTotal() {
    await api.setBudget(Number(total) || 0);
    setEditing(false);
    await d.reload();
  }

  async function addExpense() {
    if (!(Number(form.amount) > 0)) { d.toast('Enter an amount'); return; }
    setBusy(true);
    try {
      const receipt = file ? await api.uploadProof(file, d.me.user_id) : null;
      await api.addExpense({
        completion_id: null, category: form.category, payee: form.payee.trim() || null, amount_usd: Number(form.amount),
        new_players: form.newPlayers ? Number(form.newPlayers) : null, receipt_path: receipt, paid_by: d.me.user_id,
      });
      setForm({ category: 'Tools', payee: '', amount: '', newPlayers: '' });
      setFile(null);
      setAdding(false);
      await d.reload();
      d.toast('Expense added');
    } catch (e) { d.toast((e as Error).message); }
    setBusy(false);
  }

  async function openReceipt(path: string) {
    const url = await api.proofUrl(path);
    if (url) window.open(url, '_blank');
  }

  const byCat = CATS.map((c) => ({ c, t: d.expenses.filter((e) => e.category === c).reduce((s, e) => s + Number(e.amount_usd), 0) }))
    .concat(d.expenses.filter((e) => !CATS.includes(e.category)).length
      ? [{ c: 'Quest', t: d.expenses.filter((e) => !CATS.includes(e.category)).reduce((s, e) => s + Number(e.amount_usd), 0) }] : [])
    .filter((x) => x.t > 0);

  const paid = d.expenses.filter((e) => e.new_players != null && Number(e.new_players) > 0);

  return (
    <>
      <div className="page-head"><h1>Budget</h1></div>
      <div className="stack">
        <PaperCard tone="lime" tape="both">
          <div className="grid2" style={{ gridTemplateColumns: '1fr 1fr 1fr', textAlign: 'center' }}>
            <div><div className="kicker">Budget</div><div className="big-num">{money(d.budget)}</div></div>
            <div><div className="kicker">Spent</div><div className="big-num">{money(spent)}</div></div>
            <div><div className="kicker">Left</div><div className="big-num" style={{ color: remaining < 0 ? '#b3261e' : undefined }}>{money(remaining)}</div></div>
          </div>
          <div className="bar" style={{ marginTop: 12 }}><i style={{ width: `${d.budget ? Math.min(100, (spent / d.budget) * 100) : 0}%` }} /></div>
          {editing ? (
            <div className="row" style={{ marginTop: 10 }}>
              <input className="input" type="number" inputMode="decimal" value={total} onChange={(e) => setTotal(e.target.value)} />
              <button className="btn small" onClick={saveTotal}>Save</button>
            </div>
          ) : (
            <button className="linkbtn" style={{ marginTop: 8 }} onClick={() => setEditing(true)}>Change total budget</button>
          )}
          {byCat.length > 0 && (
            <div className="row wrap small" style={{ gap: 8, marginTop: 10 }}>
              {byCat.map((x) => <span key={x.c} className="chip dark">{x.c} {money(x.t)}</span>)}
            </div>
          )}
        </PaperCard>

        {paid.length > 0 && (
          <PaperCard tape="r">
            <h2>Cost per new player</h2>
            <table className="list"><tbody>
              {paid.map((e) => {
                const c = d.completions.find((x) => x.id === e.completion_id);
                const cpn = Number(e.amount_usd) / Number(e.new_players);
                return (
                  <tr key={e.id}>
                    <td>{c ? QUEST_BY_ID[c.quest_id]?.title : e.category}<div className="small muted">{e.payee ?? ''}</div></td>
                    <td className="num">{Number(e.new_players)} players</td>
                    <td className="num"><b style={{ color: cpn < 1 ? '#0a7a2a' : undefined }}>{money(cpn)}</b></td>
                  </tr>
                );
              })}
            </tbody></table>
          </PaperCard>
        )}

        <PaperCard tape="l">
          <div className="row between"><h2>Expenses</h2>
            {!adding && <button className="btn small" onClick={() => setAdding(true)}>+ Add</button>}</div>
          {adding && (
            <div style={{ margin: '8px 0 14px' }}>
              <p className="small muted">Paid quests (creators, boosts) add their expense automatically. Use this for tools, ads and anything else.</p>
              <div className="grid2">
                <label className="field"><span>Category</span>
                  <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {CATS.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label className="field"><span>Amount ($)</span>
                  <input className="input" type="number" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                </label>
                <label className="field"><span>Payee</span>
                  <input className="input" value={form.payee} onChange={(e) => setForm({ ...form, payee: e.target.value })} />
                </label>
                <label className="field"><span>New players (optional)</span>
                  <input className="input" type="number" inputMode="numeric" value={form.newPlayers} onChange={(e) => setForm({ ...form, newPlayers: e.target.value })} />
                </label>
              </div>
              <label className="field"><span>Receipt</span>
                <input className="input" type="file" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </label>
              <div className="row">
                <button className="btn" disabled={busy} onClick={addExpense}>{busy ? 'Saving…' : 'Save expense'}</button>
                <button className="btn ghost" onClick={() => setAdding(false)}>Cancel</button>
              </div>
            </div>
          )}
          {d.expenses.length === 0 ? <div className="empty">No money spent yet</div> : (
            <table className="list"><tbody>
              {d.expenses.map((e) => {
                const c = d.completions.find((x) => x.id === e.completion_id);
                return (
                  <tr key={e.id}>
                    <td>
                      <b>{e.payee || e.category}</b>
                      <div className="small muted">
                        {e.category} · {prettyDay(dayKey(e.paid_at))} · {d.memberById(e.paid_by)?.display_name ?? ''}
                        {c && <> · {QUEST_BY_ID[c.quest_id]?.title}</>}
                      </div>
                      {e.receipt_path && <button className="linkbtn" onClick={() => openReceipt(e.receipt_path!)}>Receipt</button>}
                    </td>
                    <td className="num"><b>{money(Number(e.amount_usd))}</b></td>
                  </tr>
                );
              })}
            </tbody></table>
          )}
        </PaperCard>
      </div>
    </>
  );
}
