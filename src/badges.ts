// Badge rules. Badges are computed from data; a row is written the first time one is earned
// so the activity feed can announce it.
import { VIDEO_QUESTS } from './quests';
import type { GateStatus } from './phases';
import type { Completion, Expense } from './types';
import { dailyStreak } from './xp';

export interface BadgeDef {
  id: string;
  name: string;
  emoji: string;
  description: string;
}

export const BADGES: BadgeDef[] = [
  { id: 'first_tee', name: 'First Tee', emoji: '🏌️', description: 'First quest logged.' },
  { id: 'fairway_finder', name: 'Fairway Finder', emoji: '🟩', description: '7 day streak.' },
  { id: 'iron_man', name: 'Iron Man', emoji: '🦾', description: '30 day streak.' },
  { id: 'viral', name: 'Viral', emoji: '🔥', description: 'A logged video with 10,000+ views.' },
  { id: 'going_pro', name: 'Going Pro', emoji: '🏆', description: 'A logged video with 100,000+ views.' },
  { id: 'recruiter', name: 'Recruiter', emoji: '🤝', description: '5 ambassadors signed.' },
  { id: 'press_pass', name: 'Press Pass', emoji: '📰', description: 'First article published about One Shot Golf.' },
  { id: 'hole_in_one', name: 'Hole in One', emoji: '⛳', description: 'A phase cleared before its end date.' },
  { id: 'big_spender', name: 'Big Spender', emoji: '💸', description: 'First paid quest.' },
  { id: 'smart_money', name: 'Smart Money', emoji: '🧠', description: 'Cost per new player under $1 on a paid quest.' },
];

export const BADGE_BY_ID: Record<string, BadgeDef> = Object.fromEntries(BADGES.map((b) => [b.id, b]));

export interface BadgeInput {
  userId: string;
  completions: Completion[];
  expenses: Expense[];
  gates: GateStatus[];
  today: string;
}

/** Badge ids this player has earned, judged from the data as it stands. */
export function earnedBadges({ userId, completions, expenses, gates, today }: BadgeInput): Set<string> {
  const out = new Set<string>();
  const mine = completions.filter((c) => c.user_id === userId || c.together);
  const own = completions.filter((c) => c.user_id === userId);

  if (mine.length) out.add('first_tee');

  const streak = dailyStreak(completions, userId, today);
  if (streak.best >= 7) out.add('fairway_finder');
  if (streak.best >= 30) out.add('iron_man');

  const bestViews = Math.max(0, ...own.filter((c) => VIDEO_QUESTS.has(c.quest_id)).map((c) => Number(c.proof_number ?? 0)));
  if (bestViews >= 10000) out.add('viral');
  if (bestViews >= 100000) out.add('going_pro');

  if (mine.filter((c) => c.quest_id === 'h2_ambassadors').length >= 5) out.add('recruiter');
  if (mine.some((c) => c.quest_id === 'h3_press_hit')) out.add('press_pass');

  // Cleared before the end date: judged on the day it's first seen cleared, then kept as a row.
  if (gates.some((g) => g.cleared && today <= g.phase.end)) out.add('hole_in_one');

  if (own.some((c) => Number(c.cost_usd ?? 0) > 0)) out.add('big_spender');

  const ownIds = new Set(own.map((c) => c.id));
  const smart = expenses.some((e) =>
    (e.paid_by === userId || (e.completion_id != null && ownIds.has(e.completion_id))) &&
    Number(e.new_players ?? 0) > 0 && Number(e.amount_usd) / Number(e.new_players) < 1);
  if (smart) out.add('smart_money');

  return out;
}
