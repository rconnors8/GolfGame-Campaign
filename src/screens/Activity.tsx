// Every completion, override, badge, expense and Major day call, newest first, with comments.
import { useMemo, useState } from 'react';
import * as api from '../api';
import { Avatar } from '../components/Avatar';
import { PaperCard } from '../components/PaperCard';
import { BADGE_BY_ID } from '../badges';
import { useData } from '../data';
import { prettyDay, timeAgo } from '../dates';
import { QUEST_BY_ID } from '../quests';
import type { Completion } from '../types';

interface Item {
  key: string;
  at: string;
  userId: string | null;
  icon: string;
  text: string;
  completion?: Completion;
}

function useFeed(): Item[] {
  const d = useData();
  return useMemo(() => {
    const items: Item[] = [];
    for (const c of d.completions) {
      const q = QUEST_BY_ID[c.quest_id];
      items.push({
        key: `c${c.id}`, at: c.completed_at, userId: c.user_id, icon: c.together ? '👥' : '⛳', completion: c,
        text: `${q?.title ?? c.quest_id} · +${c.xp} XP${c.together ? ' (split)' : ''}`,
      });
    }
    for (const o of d.overrides) {
      items.push({ key: `o${o.id}`, at: o.created_at, userId: o.user_id, icon: '🚩', text: `Overrode the Hole ${o.phase} gate: "${o.reason}"` });
    }
    for (const b of d.badges) {
      const def = BADGE_BY_ID[b.badge_id];
      items.push({ key: `b${b.user_id}${b.badge_id}`, at: b.earned_at, userId: b.user_id, icon: def?.emoji ?? '🏅', text: `Earned the ${def?.name ?? b.badge_id} badge` });
    }
    for (const e of d.expenses) {
      if (e.completion_id) continue; // shown on the completion
      items.push({ key: `e${e.id}`, at: e.paid_at, userId: e.paid_by, icon: '💵', text: `Spent $${Number(e.amount_usd).toFixed(2)} on ${e.category}${e.payee ? ` (${e.payee})` : ''}` });
    }
    for (const m of d.majors) {
      items.push({ key: `m${m.day}`, at: m.created_at, userId: m.called_by, icon: '🏆', text: `Called a Major for ${prettyDay(m.day)}: double XP all day` });
    }
    return items.sort((a, b) => b.at.localeCompare(a.at));
  }, [d.completions, d.overrides, d.badges, d.expenses, d.majors]);
}

export function FeedList({ limit }: { limit?: number }) {
  const items = useFeed();
  const shown = limit ? items.slice(0, limit) : items;
  if (!shown.length) return <div className="empty">Nothing logged yet. Hit the first tee.</div>;
  return <div>{shown.map((it) => <FeedRow key={it.key} it={it} />)}</div>;
}

function FeedRow({ it }: { it: Item }) {
  const d = useData();
  const who = d.memberById(it.userId);
  const c = it.completion;
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState('');
  const [img, setImg] = useState<string | null>(null);
  const [views, setViews] = useState('');
  const comments = c ? d.comments.filter((x) => x.completion_id === c.id) : [];
  const q = c ? QUEST_BY_ID[c.quest_id] : undefined;

  async function send() {
    if (!c || !body.trim()) return;
    await api.addComment({ completion_id: c.id, user_id: d.me.user_id, body: body.trim() });
    setBody('');
    await d.reload();
  }
  async function showImg() {
    if (c?.proof_image_path) setImg(await api.proofUrl(c.proof_image_path));
  }
  async function saveViews() {
    if (!c || !views.trim() || Number.isNaN(Number(views))) return;
    await api.updateCompletion(c.id, { proof_number: Number(views) });
    setViews('');
    await d.reload();
    d.toast(`${q?.numberLabel ?? 'Number'} updated`);
  }

  return (
    <div className="feed-item">
      <Avatar m={who} />
      <div className="grow">
        <div className="small"><b>{who?.display_name ?? 'Someone'}</b> <span className="muted">· {timeAgo(it.at)}</span></div>
        <div>{it.icon} {it.text}</div>
        {c && (
          <div className="small" style={{ marginTop: 2 }}>
            {c.proof_link && <a href={c.proof_link} target="_blank" rel="noreferrer" style={{ marginRight: 10 }}>Open link</a>}
            {c.proof_image_path && <button className="linkbtn" onClick={showImg} style={{ marginRight: 10 }}>Screenshot</button>}
            {c.proof_number != null && <span style={{ marginRight: 10 }}>{Number(c.proof_number).toLocaleString()} {q?.numberLabel ?? ''}</span>}
            {c.cost_usd != null && <span style={{ marginRight: 10 }}>${Number(c.cost_usd).toFixed(2)}</span>}
            <button className="linkbtn" onClick={() => setOpen(!open)}>{comments.length ? `${comments.length} comment${comments.length > 1 ? 's' : ''}` : 'Comment'}</button>
          </div>
        )}
        {c?.note && <div className="hand" style={{ fontSize: 19 }}>{c.note}</div>}
        {img && <img src={img} alt="proof" style={{ maxWidth: '100%', borderRadius: 6, marginTop: 6 }} onClick={() => setImg(null)} />}
        {open && c && (
          <div>
            {comments.map((x) => (
              <div className="comment" key={x.id}><b>{d.memberById(x.user_id)?.display_name}</b> {x.body}</div>
            ))}
            {q?.numberLabel && c.user_id === d.me.user_id && (
              <div className="row" style={{ marginTop: 6 }}>
                <input className="input" type="number" inputMode="numeric" placeholder={`Update ${q.numberLabel}`} value={views} onChange={(e) => setViews(e.target.value)} />
                <button className="btn small" onClick={saveViews}>Save</button>
              </div>
            )}
            <div className="row" style={{ marginTop: 6 }}>
              <input className="input" placeholder="Say something" value={body} onChange={(e) => setBody(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
              <button className="btn small" onClick={send}>Send</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Activity() {
  return (
    <>
      <div className="page-head"><h1>Activity</h1></div>
      <PaperCard tape="l"><FeedList /></PaperCard>
    </>
  );
}
