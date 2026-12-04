import { Link } from 'react-router-dom';
import * as api from '../api';
import { PaperCard } from '../components/PaperCard';
import { useData } from '../data';

const LINKS = [
  { to: '/budget', icon: '💵', title: 'Budget', sub: 'Spend, expenses, cost per new player' },
  { to: '/forecast', icon: '📈', title: 'Forecast', sub: 'Where the numbers are heading' },
  { to: '/player', icon: '🪪', title: 'Player card', sub: 'Level, badges, streaks' },
  { to: '/activity', icon: '🗒️', title: 'Activity', sub: 'Everything, newest first' },
];

export default function More({ onSignOut }: { onSignOut: () => void }) {
  const d = useData();
  return (
    <>
      <div className="page-head"><h1>More</h1></div>
      <div className="stack">
        {LINKS.map((l, i) => (
          <Link key={l.to} to={l.to} style={{ textDecoration: 'none', display: 'block' }}>
            <PaperCard tape={i % 2 ? 'r' : 'none'} className="row">
              <span style={{ fontSize: 30 }}>{l.icon}</span>
              <div className="grow"><h3 style={{ margin: 0 }}>{l.title}</h3><div className="small muted">{l.sub}</div></div>
              <span style={{ fontSize: 22 }}>›</span>
            </PaperCard>
          </Link>
        ))}
        <p className="small" style={{ textAlign: 'center', marginTop: 24 }}>Signed in as {d.me.display_name}</p>
        <button className="btn ghost block" style={{ color: 'var(--cream)' }} onClick={async () => { await api.signOut(); onSignOut(); }}>Sign out</button>
        {api.DEMO && (
          <button className="linkbtn" style={{ display: 'block', margin: '10px auto', color: 'var(--cream)' }}
            onClick={() => { if (confirm('Wipe the demo data in this browser?')) { api.resetDemo(); location.reload(); } }}>
            Reset demo data
          </button>
        )}
      </div>
    </>
  );
}
