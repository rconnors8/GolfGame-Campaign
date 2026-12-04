// Confetti with the XP gained, and the "ball drops in the cup" moment when a hole is cleared.
import { useEffect, useState } from 'react';

const COLORS = ['#B5F02A', '#F26D7D', '#F4EFDF', '#FFD21F', '#93D817'];

export function celebrate(xp: number, label = '') {
  window.dispatchEvent(new CustomEvent('celebrate', { detail: { xp, label } }));
}
export function celebrateHole(num: number, name: string) {
  window.dispatchEvent(new CustomEvent('hole-cleared', { detail: { num, name } }));
}

interface Burst { id: number; xp: number; label: string }

export function Celebrations() {
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [hole, setHole] = useState<{ num: number; name: string } | null>(null);

  useEffect(() => {
    const onXp = (e: Event) => {
      const { xp, label } = (e as CustomEvent).detail;
      const id = Date.now() + Math.random();
      setBursts((b) => [...b, { id, xp, label }]);
      navigator.vibrate?.(30);
      window.setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 2600);
    };
    const onHole = (e: Event) => setHole((e as CustomEvent).detail);
    window.addEventListener('celebrate', onXp);
    window.addEventListener('hole-cleared', onHole);
    return () => { window.removeEventListener('celebrate', onXp); window.removeEventListener('hole-cleared', onHole); };
  }, []);

  return (
    <>
      {bursts.map((b) => (
        <div className="celebrate" key={b.id}>
          {Array.from({ length: 70 }, (_, i) => (
            <i key={i} className="confetti" style={{
              left: `${Math.random() * 100}%`,
              background: COLORS[i % COLORS.length],
              animationDuration: `${1.4 + Math.random() * 1.2}s`,
              animationDelay: `${Math.random() * 0.25}s`,
              transform: `rotate(${Math.random() * 360}deg)`,
            }} />
          ))}
          <div className="xp-pop">+{b.xp} XP{b.label && <small>{b.label}</small>}</div>
        </div>
      ))}
      {hole && (
        <div className="cup-overlay" onClick={() => setHole(null)} style={{ pointerEvents: 'auto' }}>
          <div>
            <div className="cup"><div className="green" /><div className="hole" /><div className="flag" /><div className="ball" /></div>
            <div className="kicker" style={{ color: 'var(--cream)' }}>Hole {hole.num} cleared</div>
            <h1>In the cup!</h1>
            <p className="hand" style={{ color: 'var(--cream)' }}>{hole.name} is done. On to the next tee.</p>
            <button className="btn lime" style={{ marginTop: 12 }}>Next hole</button>
          </div>
        </div>
      )}
    </>
  );
}
