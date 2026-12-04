// Phase dates and gate rules. Each phase is a hole; its gate is the green.
import { QUESTS, type Quest } from './quests';
import type { Completion, GateOverride, MetricsRow } from './types';

export type PhaseNum = 1 | 2 | 3;

export interface GateCondition {
  id: string;
  label: string;
  /** Reads the value from the metrics history (newest last). Null if there is no data yet. */
  value: (history: MetricsRow[]) => number | null;
  target: number;
  /** How to print the value and target. */
  unit: '%' | 'x' | 'weeks';
}

export interface Phase {
  num: PhaseNum;
  name: string;
  start: string; // inclusive day key
  end: string; // inclusive day key
  gateText: string;
  gate: GateCondition[];
}

const latest = (h: MetricsRow[]) => (h.length ? h[h.length - 1] : null);

/** How many weeks in a row, ending with the latest entry, daily players went up. */
export function growthStreak(history: MetricsRow[]): number | null {
  const pts = history.filter((m) => m.daily_players != null);
  if (pts.length < 2) return pts.length ? 0 : null;
  let n = 0;
  for (let i = pts.length - 1; i > 0; i--) {
    if (Number(pts[i].daily_players) > Number(pts[i - 1].daily_players)) n++;
    else break;
  }
  return n;
}

export const PHASES: Phase[] = [
  {
    num: 1, name: 'Fix the leaks', start: '2026-12-07', end: '2027-01-17',
    gateText: '20% of new players back on day 7, plus friend groups and reminders shipped.',
    gate: [
      { id: 'd7', label: 'Day 7 return', unit: '%', target: 20, value: (h) => num(latest(h)?.day7_return_pct) },
    ],
  },
  {
    num: 2, name: 'Own the campus', start: '2027-01-18', end: '2027-02-28',
    gateText: '1 share for every 3 rounds, and half of new players coming from shared links.',
    gate: [
      { id: 'spr', label: 'Shares per round', unit: 'x', target: 1 / 3, value: (h) => num(latest(h)?.shares_per_round) },
      { id: 'fromShares', label: 'New from shares', unit: '%', target: 50, value: (h) => num(latest(h)?.from_shares_pct) },
    ],
  },
  {
    num: 3, name: 'Go wide', start: '2027-03-01', end: '2027-04-18',
    gateText: 'Daily players growing every week without depending on paid ads.',
    gate: [
      { id: 'growth', label: 'Weeks of growth', unit: 'weeks', target: 4, value: growthStreak },
    ],
  },
];

function num(v: number | string | null | undefined): number | null {
  return v == null ? null : Number(v);
}

export function phaseOf(n: number): Phase {
  return PHASES[Math.min(3, Math.max(1, n)) - 1];
}

/** The phase whose date window holds this day, or the nearest one. */
export function phaseForDay(day: string): Phase {
  if (day < PHASES[0].start) return PHASES[0];
  return PHASES.find((p) => day >= p.start && day <= p.end) ?? PHASES[2];
}

export function requiredQuests(phase: PhaseNum): Quest[] {
  return QUESTS.filter((q) => q.phase === phase && q.required);
}

/** Completions that count toward a quest. Phase 0 quests count in any phase. */
export function countFor(questId: string, completions: Completion[]): number {
  return completions.filter((c) => c.quest_id === questId).length;
}

export function questDone(q: Quest, completions: Completion[]): boolean {
  const n = countFor(q.id, completions);
  if (q.type === 'one' || q.type === 'gate') return n >= 1;
  if (q.type === 'count') return n >= (q.target ?? 1);
  return false; // repeatable, daily and weekly quests are never "done"
}

export interface GateStatus {
  phase: Phase;
  /** 0..1 per condition. */
  rings: { cond: GateCondition; value: number | null; progress: number; met: boolean }[];
  requiredDone: number;
  requiredTotal: number;
  metricsMet: boolean;
  questsMet: boolean;
  overridden: GateOverride | null;
  cleared: boolean;
}

export function gateStatus(
  num: PhaseNum,
  completions: Completion[],
  history: MetricsRow[],
  overrides: GateOverride[],
): GateStatus {
  const phase = phaseOf(num);
  const sorted = [...history].sort((a, b) => a.week_start.localeCompare(b.week_start));
  const rings = phase.gate.map((cond) => {
    const value = cond.value(sorted);
    const progress = value == null ? 0 : Math.max(0, Math.min(1, value / cond.target));
    return { cond, value, progress, met: value != null && value >= cond.target - 1e-9 };
  });
  const req = requiredQuests(num);
  const requiredDone = req.filter((q) => questDone(q, completions)).length;
  const metricsMet = rings.every((r) => r.met);
  const questsMet = requiredDone === req.length;
  const overridden = overrides.find((o) => o.phase === num) ?? null;
  return {
    phase, rings, requiredDone, requiredTotal: req.length, metricsMet, questsMet, overridden,
    cleared: (metricsMet && questsMet) || overridden != null,
  };
}

/** Holes unlock in order: a hole is open once the one before it is cleared. */
export function unlocked(num: PhaseNum, statuses: GateStatus[]): boolean {
  return num === 1 || statuses[num - 2].cleared;
}

/** The hole being played: the first one not yet cleared (or the last hole). */
export function currentPhase(statuses: GateStatus[]): PhaseNum {
  const s = statuses.find((x) => !x.cleared);
  return (s ? s.phase.num : 3) as PhaseNum;
}

export function formatGateValue(v: number | null, unit: GateCondition['unit']): string {
  if (v == null) return '·';
  if (unit === '%') return `${round(v)}%`;
  if (unit === 'x') return v.toFixed(2);
  return `${v}`;
}

function round(v: number) {
  return Math.round(v * 10) / 10;
}
