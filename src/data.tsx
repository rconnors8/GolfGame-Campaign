// App state: loads every table once (two players and a few hundred rows is small),
// derives gates, the current hole and badges, and refreshes after each write.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as api from './api';
import { earnedBadges } from './badges';
import { dayKey } from './dates';
import { currentPhase, gateStatus, type GateStatus, type PhaseNum } from './phases';
import type { TeamMember } from './types';

interface Ctx extends api.AllData {
  me: TeamMember;
  other: TeamMember | null;
  memberById: (id: string | null | undefined) => TeamMember | undefined;
  gates: GateStatus[];
  phase: PhaseNum;
  today: string;
  majorSet: Set<string>;
  reload: () => Promise<void>;
  toast: (msg: string) => void;
}

const DataCtx = createContext<Ctx | null>(null);

export function useData(): Ctx {
  const c = useContext(DataCtx);
  if (!c) throw new Error('useData outside DataProvider');
  return c;
}

export function DataProvider({ userId, children, onNotMember }: { userId: string; children: ReactNode; onNotMember: () => void }) {
  const [data, setData] = useState<api.AllData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [today, setToday] = useState(dayKey());
  const toastTimer = useRef<number | undefined>(undefined);

  const reload = useCallback(async () => {
    try {
      setData(await api.loadAll());
      setError(null);
      setToday(dayKey());
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    reload();
    const onFocus = () => reload();
    window.addEventListener('focus', onFocus);
    const t = window.setInterval(reload, 60000);
    return () => { window.removeEventListener('focus', onFocus); window.clearInterval(t); };
  }, [reload]);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 3200);
  }, []);

  const derived = useMemo(() => {
    if (!data) return null;
    const gates = ([1, 2, 3] as const).map((p) => gateStatus(p, data.completions, data.metrics, data.overrides));
    return { gates, phase: currentPhase(gates), majorSet: new Set(data.majors.map((m) => m.day)) };
  }, [data]);

  const me = data?.team.find((t) => t.user_id === userId);

  // Write badge rows the first time they're earned, so the feed can announce them.
  useEffect(() => {
    if (!data || !derived) return;
    const rows: { user_id: string; badge_id: string }[] = [];
    for (const m of data.team) {
      const earned = earnedBadges({
        userId: m.user_id, completions: data.completions, expenses: data.expenses, gates: derived.gates, today,
      });
      for (const b of earned) {
        if (!data.badges.some((x) => x.user_id === m.user_id && x.badge_id === b)) rows.push({ user_id: m.user_id, badge_id: b });
      }
    }
    if (rows.length) api.addBadges(rows).then(reload).catch(() => {});
  }, [data, derived, today, reload]);

  useEffect(() => {
    if (data && !me) onNotMember();
  }, [data, me, onNotMember]);

  if (error && !data) {
    return (
      <div className="center-screen">
        <div className="paper">
          <h2>Couldn't load the campaign</h2>
          <p className="muted">{error}</p>
          <button className="btn" onClick={reload}>Try again</button>
        </div>
      </div>
    );
  }
  if (!data || !derived || !me) return <div className="center-screen"><div className="loader">Teeing up…</div></div>;

  const value: Ctx = {
    ...data, ...derived, me, today, reload, toast,
    other: data.team.find((t) => t.user_id !== me.user_id) ?? null,
    memberById: (id) => data.team.find((t) => t.user_id === id),
  };
  return (
    <DataCtx.Provider value={value}>
      {children}
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
    </DataCtx.Provider>
  );
}
