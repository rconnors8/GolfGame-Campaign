import { describe, expect, it } from 'vitest';
import { paidPerWeek, runForecast, sensitivity, viralFactor, type ForecastInputs } from '../forecast';

const base: ForecastInputs = {
  startDaily: 100, seeded: 50, sharesPerRound: 0.2, clicksPerShare: 0.5,
  conversion: 0.3, retention: 0.2, paidSpend: 100, costPerPlayer: 2,
};

describe('forecast model', () => {
  it('runs 20 weeks plus the starting week', () => {
    expect(runForecast(base)).toHaveLength(21);
  });
  it('follows the spec formulas for week 1', () => {
    const [w0, w1] = runForecast(base);
    expect(w0).toEqual({ week: 0, newPlayers: 0, dailyPlayers: 100, rounds: 700 });
    // new = 50 seeded + 50 paid + 700 rounds × 0.2 × 0.5 × 0.3 = 121
    expect(w1.newPlayers).toBeCloseTo(121);
    // daily = 100 × 0.2 + 121 / 7
    expect(w1.dailyPlayers).toBeCloseTo(20 + 121 / 7);
    expect(w1.rounds).toBeCloseTo(w1.dailyPlayers * 7);
  });
  it('treats paid as spend divided by cost per new player', () => {
    expect(paidPerWeek(base)).toBe(50);
    expect(paidPerWeek({ ...base, costPerPlayer: 0 })).toBe(0);
  });
  it('decays to zero with no inflow', () => {
    const none = { ...base, seeded: 0, paidSpend: 0, sharesPerRound: 0 };
    expect(runForecast(none)[20].dailyPlayers).toBeLessThan(1e-6);
  });
  it('computes the viral factor', () => {
    expect(viralFactor(base)).toBeCloseTo(7 * 0.2 * 0.5 * 0.3);
  });
  it('grows when the viral factor plus retention beats 1', () => {
    const hot = { ...base, sharesPerRound: 1, clicksPerShare: 1, conversion: 0.5, retention: 0.5 };
    const f = runForecast(hot);
    expect(f[20].dailyPlayers).toBeGreaterThan(f[10].dailyPlayers);
  });
  it('ranks sliders by how much a 10% nudge moves week 20', () => {
    const s = sensitivity(base);
    expect(s).toHaveLength(6);
    for (let i = 1; i < s.length; i++) expect(s[i - 1].delta).toBeGreaterThanOrEqual(s[i].delta);
    // Every nudge up helps in this model.
    expect(s.every((x) => x.delta >= 0)).toBe(true);
  });
});
