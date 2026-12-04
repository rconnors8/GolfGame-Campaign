import { describe, expect, it } from 'vitest';
import { QUEST_BY_ID } from '../quests';
import { canLog, dailyStreak, inFirstHalf, levelFor, questXp, streakFrom, totalXp, videoStreak, weekXp } from '../xp';
import { addDays, weekStart } from '../dates';
import type { Completion } from '../types';

const R = 'ryan', M = 'myles';
let n = 0;
function c(quest_id: string, user_id: string, day: string, extra: Partial<Completion> = {}): Completion {
  return {
    id: `c${n++}`, quest_id, phase: 1, user_id, together: false, xp: 10, proof_link: null,
    proof_image_path: null, proof_number: null, cost_usd: null, note: null,
    // 17:00 UTC is noon Eastern, safely inside the Eastern day.
    completed_at: `${day}T17:00:00Z`, ...extra,
  };
}

describe('bonus rules', () => {
  const none = new Set<string>();
  it('gives +50% in the first half of a phase window', () => {
    expect(questXp(QUEST_BY_ID.h1_friend_groups, '2026-12-07', none).total).toBe(600);
    expect(questXp(QUEST_BY_ID.h1_friend_groups, '2026-12-27', none).total).toBe(600);
  });
  it('gives base XP in the second half', () => {
    expect(questXp(QUEST_BY_ID.h1_friend_groups, '2026-12-28', none).total).toBe(400);
    expect(questXp(QUEST_BY_ID.h1_friend_groups, '2027-01-17', none).total).toBe(400);
  });
  it('gives base XP outside the window', () => {
    expect(questXp(QUEST_BY_ID.h1_friend_groups, '2027-02-01', none).total).toBe(400);
    expect(inFirstHalf('2026-12-01', '2026-12-07', '2027-01-17')).toBe(false);
  });
  it('doubles on a Major day and stacks with the early bonus', () => {
    const majors = new Set(['2026-12-10', '2027-01-10']);
    expect(questXp(QUEST_BY_ID.h1_friend_groups, '2026-12-10', majors).total).toBe(1200);
    expect(questXp(QUEST_BY_ID.h1_friend_groups, '2027-01-10', majors).total).toBe(800);
  });
  it('uses the current phase window for anytime quests', () => {
    expect(questXp(QUEST_BY_ID.daily_video, '2027-01-19', new Set()).total).toBe(30); // early Hole 2
    expect(questXp(QUEST_BY_ID.daily_video, '2027-02-27', new Set()).total).toBe(20); // late Hole 2
  });
});

describe('XP totals', () => {
  const list = [
    c('h1_reminders', R, '2026-12-08', { xp: 300 }),
    c('any_retro', M, '2026-12-09', { xp: 60, together: true }),
    c('daily_video', M, '2026-12-09', { xp: 30 }),
  ];
  it('credits own completions and splits together ones', () => {
    expect(totalXp(list, R)).toBe(330);
    expect(totalXp(list, M)).toBe(60);
  });
  it('counts only this week for the weekly board', () => {
    const later = [...list, c('daily_video', R, '2026-12-15', { xp: 20 })];
    expect(weekXp(later, R, '2026-12-16')).toBe(20);
    expect(weekXp(later, M, '2026-12-16')).toBe(0);
  });
});

describe('levels', () => {
  it('starts at Range Rat', () => {
    expect(levelFor(0)).toMatchObject({ index: 0, name: 'Range Rat', toNext: 500 });
  });
  it('levels up every 500 XP', () => {
    expect(levelFor(499).name).toBe('Range Rat');
    expect(levelFor(500).name).toBe('Weekend Hacker');
    expect(levelFor(1250)).toMatchObject({ name: 'Bogey Golfer', into: 250, progress: 0.5 });
  });
  it('tops out at One in a Million', () => {
    expect(levelFor(3500)).toMatchObject({ name: 'One in a Million', toNext: 0, progress: 1 });
    expect(levelFor(99999).name).toBe('One in a Million');
  });
});

describe('streaks', () => {
  it('counts consecutive days and stays alive until midnight', () => {
    const days = new Set(['2026-12-07', '2026-12-08', '2026-12-09']);
    expect(streakFrom(days, '2026-12-09')).toEqual({ current: 3, best: 3, doneToday: true });
    expect(streakFrom(days, '2026-12-10')).toEqual({ current: 3, best: 3, doneToday: false });
    expect(streakFrom(days, '2026-12-11').current).toBe(0);
  });
  it('tracks the best run', () => {
    const days = new Set(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-10']);
    expect(streakFrom(days, '2026-12-10')).toMatchObject({ current: 1, best: 4 });
  });
  it('counts any daily quest for the daily streak, only videos for the video streak', () => {
    const list = [
      c('daily_chat_share', R, '2026-12-07'),
      c('daily_video', R, '2026-12-08'),
      c('daily_chat_share', R, '2026-12-09'),
      c('h1_reminders', R, '2026-12-06'),
      c('daily_video', M, '2026-12-06'),
    ];
    expect(dailyStreak(list, R, '2026-12-09').current).toBe(3);
    expect(videoStreak(list, R, '2026-12-09').current).toBe(1); // yesterday's video keeps it alive
    expect(videoStreak(list, R, '2026-12-10').current).toBe(0);
    expect(videoStreak(list, R, '2026-12-08').current).toBe(1);
  });
  it('uses Eastern midnight, not UTC', () => {
    // 11:30 PM Eastern on Dec 7 is 04:30 UTC on Dec 8.
    const late = c('daily_video', R, '2026-12-07', { completed_at: '2026-12-08T04:30:00Z' });
    expect(videoStreak([late], R, '2026-12-07')).toMatchObject({ current: 1, doneToday: true });
  });
});

describe('quest availability', () => {
  it('blocks one time quests once done, by anyone', () => {
    expect(canLog(QUEST_BY_ID.h1_reminders, [c('h1_reminders', M, '2026-12-08')], R).ok).toBe(false);
  });
  it('stops count quests at the target', () => {
    const q = QUEST_BY_ID.h1_golf_crews;
    const two = [c(q.id, R, '2026-12-08'), c(q.id, M, '2026-12-09')];
    expect(canLog(q, two, R).ok).toBe(true);
    expect(canLog(q, [...two, c(q.id, R, '2026-12-10')], R).ok).toBe(false);
  });
  it('limits the chat share to once a day per player', () => {
    const q = QUEST_BY_ID.daily_chat_share;
    const list = [c(q.id, R, '2026-12-08')];
    expect(canLog(q, list, R, '2026-12-08').ok).toBe(false);
    expect(canLog(q, list, M, '2026-12-08').ok).toBe(true);
    expect(canLog(q, list, R, '2026-12-09').ok).toBe(true);
  });
  it('lets videos be logged many times a day', () => {
    const q = QUEST_BY_ID.daily_video;
    expect(canLog(q, [c(q.id, R, '2026-12-08'), c(q.id, R, '2026-12-08')], R, '2026-12-08').ok).toBe(true);
  });
  it('allows weekly quests once a week', () => {
    const q = QUEST_BY_ID.any_retro;
    const list = [c(q.id, R, '2026-12-08')]; // a Tuesday
    expect(canLog(q, list, M, '2026-12-13').ok).toBe(false); // Sunday, same week
    expect(canLog(q, list, M, '2026-12-14').ok).toBe(true); // next Monday
  });
});

describe('dates', () => {
  it('finds the Monday of a week', () => {
    expect(weekStart('2026-12-07')).toBe('2026-12-07');
    expect(weekStart('2026-12-13')).toBe('2026-12-07');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});
