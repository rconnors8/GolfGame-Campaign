import { useState } from 'react';
import * as api from '../api';

export default function SignIn({ onSignedIn, notice }: { onSignedIn: () => void; notice?: string | null }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await api.signIn(email.trim(), password);
      onSignedIn();
    } catch (x) {
      setErr((x as Error).message);
    }
    setBusy(false);
  }

  async function demo(id: string) {
    await api.signIn(id, '');
    onSignedIn();
  }

  return (
    <div className="center-screen">
      <div style={{ width: '100%', maxWidth: 380 }}>
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div className="kicker">One Shot Golf</div>
          <h1 style={{ color: 'var(--lime)', fontSize: 48, margin: '4px 0' }}>Campaign Mode</h1>
          <p className="hand">Three holes. Two players. One game to grow.</p>
        </div>
        <div className="paper" style={{ paddingTop: 22 }}>
          <i className="tape l" /><i className="tape r" />
          {api.DEMO ? (
            <>
              <h2>Demo mode</h2>
              <p className="small">Supabase isn't connected yet, so this runs on sample data saved in this browser only. Pick a player.</p>
              <div className="grid2" style={{ marginTop: 12 }}>
                {api.DEMO_TEAM.map((m) => (
                  <button key={m.user_id} className="btn" style={{ background: m.color, color: 'var(--deep)' }} onClick={() => demo(m.user_id)}>
                    {m.display_name}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <form onSubmit={submit}>
              <h2>Sign in</h2>
              {notice && <p className="error">{notice}</p>}
              <label className="field"><span>Email</span>
                <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <label className="field"><span>Password</span>
                <input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              {err && <p className="error">{err}</p>}
              <button className="btn huge block" disabled={busy}>{busy ? 'Teeing up…' : 'Tee off'}</button>
              <p className="small muted" style={{ marginTop: 10, textAlign: 'center' }}>Only Ryan and Myles can sign in.</p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
