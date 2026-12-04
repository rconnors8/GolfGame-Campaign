// XP, bonus rules, levels and streaks. All computed in the frontend from completions.
import { dayKey, addDays, weekStart } from './dates';
import { PHASES, phaseForDay } from './phases';
import { QUEST_BY_ID, type Quest } from './quests';
import type { Completion } from './types';

export const XP_PER_LEVEL = 500;
export const LEVEL_NAMES = [
  'Range Rat', 'Weekend Hacker', 'Bogey Golfer', 'Club Champ',
  'Scratch', 'Tour Card', 'Major Winner', 'One in a Million',
];

export interface XpBreakdown {
  base: number;
  earlyBonus: boolean;
  major: boolean;
  total: number;
}

/**
 * XP for finishing a quest on a given Eastern day.
 * +50% in the first half of the phase's date window; doubled on a Major day. They stack.
 * Anytime quests use the phase whose window holds the day.
 */
export function questXp(q: Quest, day: string, majorDays: Set<string>): XpBreakdown {
  const phase = q.phase === 0 ? phaseForDay(day) : PHASES[q.phase - 1];
  const earlyBonus = inFirstHalf(day, phase.start, phase.end);
  const major = majorDays.has(day);
  let total = q.xp;
  if (earlyBonus) total *= 1.5;
  if (major) total *= 2;
  return { base: q.xp, earlyBonus, major, total: Math.round(total) };
}

export function inFirstHalf(day: string, start: string, end: string): boolean {
  if (day < start || day > end) return false;
  const s = Date.parse(start), e = Date.parse(end) + 86400000; // end is inclusive
  return Date.parse(day) + 43200000 < s + (e - s) / 2; // compare the middle of the day
}

/** XP a player earned from one completion: their own in full, together ones split evenly. */
export function xpShare(c: Completion, userId: string): number {
  if (c.together) return c.xp / 2;
  return c.user_id === userId ? c.xp : 0;
}

export function involves(c: Completion, userId: string): boolean {
  return c.together || c.user_id === userId;
}

export function totalXp(completions: Completion[], userId: string, sinceDay?: string): number {
  let t = 0;
  for (const c of completions) {
    if (sinceDay && dayKey(c.completed_at) < sinceDay) continue;
    t += xpShare(c, userId);
  }
  return Math.round(t);
}

export function weekXp(completions: Completion[], userId: string, today = dayKey()): number {
  const ws = weekStart(today);
  return Math.round(
    completions
      .filter((c) => { const d = dayKey(c.completed_at); return d >= ws && d <= addDays(ws, 6); })
      .reduce((t, c) => t + xpShare(c, userId), 0),
  );
}

export interface Level {
  index: number; // 0 based
  name: string;
  into: number; // XP into this level
  toNext: number; // XP still needed for the next level (0 at max)
  progress: number; // 0..1
}

export function levelFor(xp: number): Level {
  const raw = Math.floor(Math.max(0, xp) / XP_PER_LEVEL);
  const index = Math.min(raw, LEVEL_NAMES.length - 1);
  const maxed = raw >= LEVEL_NAMES.length - 1;
  const into = maxed ? xp - index * XP_PER_LEVEL : xp % XP_PER_LEVEL;
  return {
    index, name: LEVEL_NAMES[index], into,
    toNext: maxed ? 0 : XP_PER_LEVEL - into,
    progress: maxed ? 1 : into / XP_PER_LEVEL,
  };
}

/** Eastern days on which this player logged a completion matching the filter. */
function activeDays(completions: Completion[], userId: string, match: (q: Quest | undefined, c: Completion) => boolean): Set<string> {
  const days = new Set<string>();
  for (const c of completions) {
    if (c.user_id !== userId) continue;
    if (match(QUEST_BY_ID[c.quest_id], c)) days.add(dayKey(c.completed_at));
  }
  return days;
}

export interface Streak {
  current: number;
  best: number;
  doneToday: boolean;
}

/**
 * Consecutive Eastern days with at least one matching completion.
 * The current streak stays alive through today until midnight even if today isn't logged yet.
 */
export function streakFrom(days: Set<string>, today = dayKey()): Streak {
  const doneToday = days.has(today);
  let current = 0;
  let d = doneToday ? today : addDays(today, -1);
  while (days.has(d)) { current++; d = addDays(d, -1); }

  let best = 0;
  for (const day of days) {
    if (days.has(addDays(day, -1))) continue; // not the start of a run
    let n = 0, x = day;
    while (days.has(x)) { n++; x = addDays(x, 1); }
    best = Math.max(best, n);
  }
  return { current, best, doneToday };
}

export function dailyStreak(completions: Completion[], userId: string, today = dayKey()): Streak {
  return streakFrom(activeDays(completions, userId, (q) => q?.type === 'daily'), today);
}

export function videoStreak(completions: Completion[], userId: string, today = dayKey()): Streak {
  return streakFrom(activeDays(completions, userId, (_q, c) => c.quest_id === 'daily_video'), today);
}

export interface QuestAvailability {
  ok: boolean;
  reason?: string;
}

/** Can this player log this quest right now? */
export function canLog(q: Quest, completions: Completion[], userId: string, today = dayKey()): QuestAvailability {
  const mine = completions.filter((c) => c.quest_id === q.id);
  switch (q.type) {
    case 'one':
      return mine.length ? { ok: false, reason: 'Done' } : { ok: true };
    case 'count':
      return mine.length >= (q.target ?? 1) ? { ok: false, reason: 'Done' } : { ok: true };
    case 'daily': {
      if (!q.maxPerDay) return { ok: true };
      const n = mine.filter((c) => c.user_id === userId && dayKey(c.completed_at) === today).length;
      return n >= q.maxPerDay ? { ok: false, reason: 'Done today' } : { ok: true };
    }
    case 'weekly': {
      const ws = weekStart(today);
      return mine.some((c) => dayKey(c.completed_at) >= ws)
        ? { ok: false, reason: 'Done this week' } : { ok: true };
    }
    case 'gate':
      return mine.length ? { ok: false, reason: 'Claimed' } : { ok: true };
    default:
      return { ok: true };
  }
}
