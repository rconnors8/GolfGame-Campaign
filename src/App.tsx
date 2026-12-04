import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import * as api from './api';
import { Celebrations, celebrateHole } from './components/Celebrate';
import { DataProvider, useData } from './data';
import Activity from './screens/Activity';
import Budget from './screens/Budget';
import Clubhouse from './screens/Clubhouse';
import CourseMap from './screens/CourseMap';
import Forecast from './screens/Forecast';
import MetricsHQ from './screens/MetricsHQ';
import More from './screens/More';
import PlayerCard from './screens/PlayerCard';
import QuestBoard from './screens/QuestBoard';
import SignIn from './screens/SignIn';

export default function App() {
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const [notice, setNotice] = useState<string | null>(null);

  const check = useCallback(async () => setUserId(await api.currentUserId()), []);
  useEffect(() => {
    check();
    return api.onAuthChange(check);
  }, [check]);

  const notMember = useCallback(async () => {
    await api.signOut();
    setNotice('That account isn\'t on the team.');
    setUserId(null);
  }, []);

  if (userId === undefined) return <div className="center-screen"><div className="loader">Teeing up…</div></div>;
  if (!userId) return <SignIn onSignedIn={() => { setNotice(null); check(); }} notice={notice} />;

  return (
    <BrowserRouter>
      {api.DEMO && <div className="demo-banner">Demo mode · data stays in this browser</div>}
      <DataProvider userId={userId} onNotMember={notMember}>
        <HoleWatcher />
        <main className="app">
          <Routes>
            <Route path="/" element={<Clubhouse />} />
            <Route path="/course" element={<CourseMap />} />
            <Route path="/quests" element={<QuestBoard />} />
            <Route path="/metrics" element={<MetricsHQ />} />
            <Route path="/budget" element={<Budget />} />
            <Route path="/forecast" element={<Forecast />} />
            <Route path="/player" element={<PlayerCard />} />
            <Route path="/activity" element={<Activity />} />
            <Route path="/more" element={<More onSignOut={() => setUserId(null)} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <nav className="nav">
          <div className="nav-inner">
            <NavLink to="/" end><span className="ico">⛳</span>Clubhouse</NavLink>
            <NavLink to="/quests"><span className="ico">🎯</span>Quests</NavLink>
            <NavLink to="/course"><span className="ico">🗺️</span>Course</NavLink>
            <NavLink to="/metrics"><span className="ico">📊</span>Metrics</NavLink>
            <NavLink to="/more"><span className="ico">☰</span>More</NavLink>
          </div>
        </nav>
        <Celebrations />
      </DataProvider>
    </BrowserRouter>
  );
}

/** Plays the "ball drops in the cup" moment the first time this device sees a hole cleared. */
function HoleWatcher() {
  const { gates } = useData();
  useEffect(() => {
    const seen = new Set<number>(JSON.parse(localStorage.getItem('holes_seen') ?? '[]'));
    for (const g of gates) {
      if (g.cleared && !seen.has(g.phase.num)) {
        seen.add(g.phase.num);
        localStorage.setItem('holes_seen', JSON.stringify([...seen]));
        celebrateHole(g.phase.num, g.phase.name);
        break;
      }
    }
  }, [gates]);
  return null;
}
