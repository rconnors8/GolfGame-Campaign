import { describe, expect, it } from 'vitest';
import { currentPhase, gateStatus, growthStreak, unlocked } from '../phases';
import { earnedBadges } from '../badges';
import type { Completion, MetricsRow } from '../types';

let n = 0;
const done = (quest_id: string, user_id = 'ryan', extra: Partial<Completion> = {}): Completion => ({
  id: `c${n++}`, quest_id, phase: 1, user_id, together: false, xp: 10, proof_link: null,
  proof_image_path: null, proof_number: null, cost_usd: null, note: null, completed_at: '2026-12-10T17:00:00Z', ...extra,
});
const week = (week_start: string, v: Partial<MetricsRow>): MetricsRow => ({
  id: week_start, week_start, day7_return_pct: null, shares_per_round: null, from_shares_pct: null,
  daily_players: null, active_groups: null, video_views: null, note: null, entered_by: null, created_at: '', ...v,
});
const hole1Required = [
  ...Array.from({ length: 6 }, () => done('h1_domain_review')),
  done('h1_netlify_links'), done('h1_putting_fix'), done('h1_friend_groups'),
  done('h1_reminders'), done('h1_share_rank'), done('h1_analytics'),
];

describe('gates', () => {
  it('needs both the quests and the metric', () => {
    const metric = [week('2026-12-07', { day7_return_pct: 22 })];
    expect(gateStatus(1, [], metric, []).cleared).toBe(false);
    expect(gateStatus(1, hole1Required, [], []).cleared).toBe(false);
    expect(gateStatus(1, hole1Required, metric, []).cleared).toBe(true);
  });
  it('reads the latest weekly entry', () => {
    const h = [week('2026-12-14', { day7_return_pct: 15 }), week('2026-12-07', { day7_return_pct: 25 })];
    const g = gateStatus(1, hole1Required, h, []);
    expect(g.rings[0].value).toBe(15);
    expect(g.rings[0].progress).toBe(0.75);
    expect(g.cleared).toBe(false);
  });
  it('clears with an override', () => {
    const o = { id: 'o', phase: 1, reason: 'Target was wrong', user_id: 'ryan', created_at: '' };
    expect(gateStatus(1, [], [], [o]).cleared).toBe(true);
  });
  it('unlocks holes in order', () => {
    const metric = [week('2026-12-07', { day7_return_pct: 22 })];
    const s = ([1, 2, 3] as const).map((p) => gateStatus(p, hole1Required, metric, []));
    expect(unlocked(2, s)).toBe(true);
    expect(unlocked(3, s)).toBe(false);
    expect(currentPhase(s)).toBe(2);
  });
  it('counts weeks of growth for Hole 3', () => {
    const h = [10, 12, 11, 13, 15, 18].map((d, i) => week(`2027-03-${String(i + 1).padStart(2, '0')}`, { daily_players: d }));
    expect(growthStreak(h)).toBe(3);
  });
});

describe('badges', () => {
  const base = { expenses: [], gates: [], today: '2026-12-10' };
  it('gives First Tee for the first quest', () => {
    expect(earnedBadges({ ...base, userId: 'ryan', completions: [done('h1_reminders')] }).has('first_tee')).toBe(true);
    expect(earnedBadges({ ...base, userId: 'myles', completions: [done('h1_reminders')] }).has('first_tee')).toBe(false);
  });
  it('gives Viral and Going Pro on video views', () => {
    const b = earnedBadges({ ...base, userId: 'ryan', completions: [done('daily_video', 'ryan', { proof_number: 120000 })] });
    expect(b.has('viral') && b.has('going_pro')).toBe(true);
  });
  it('gives Smart Money under $1 per new player', () => {
    const c = done('any_paid_creator', 'myles', { cost_usd: 40 });
    const e = { id: 'e', completion_id: c.id, category: 'Paid', payee: 'x', amount_usd: 40, new_players: 50, receipt_path: null, paid_by: 'myles', paid_at: '' };
    const b = earnedBadges({ ...base, userId: 'myles', completions: [c], expenses: [e] });
    expect(b.has('big_spender') && b.has('smart_money')).toBe(true);
  });
});
