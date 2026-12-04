// The Forecast simulator: a simple weekly growth model (section 3.7 of the spec).

export interface ForecastInputs {
  /** Daily players at the start (week 0). */
  startDaily: number;
  /** Seeded new players per week (ambassadors, posts, outreach). */
  seeded: number;
  sharesPerRound: number;
  clicksPerShare: number;
  /** Share click to new player conversion, 0..1. */
  conversion: number;
  /** Day 7 return rate, used as weekly retention, 0..1. */
  retention: number;
  /** Paid spend per week in dollars. */
  paidSpend: number;
  /** Dollars per paid new player. */
  costPerPlayer: number;
}

export interface ForecastWeek {
  week: number;
  newPlayers: number;
  dailyPlayers: number;
  rounds: number;
}

export const WEEKS = 20;

export function paidPerWeek(i: ForecastInputs): number {
  return i.costPerPlayer > 0 ? i.paidSpend / i.costPerPlayer : 0;
}

/**
 * Run the model week by week.
 *   new players this week = seeded + paid + (last week's rounds × shares per round × clicks per share × conversion)
 *   daily players next week = (daily players this week × retention) + (new players this week ÷ 7)
 *   rounds per week = daily players × 7
 * Week 0 is the starting point.
 */
export function runForecast(i: ForecastInputs, weeks = WEEKS): ForecastWeek[] {
  const out: ForecastWeek[] = [];
  let daily = Math.max(0, i.startDaily);
  let rounds = daily * 7;
  out.push({ week: 0, newPlayers: 0, dailyPlayers: daily, rounds });
  const paid = paidPerWeek(i);
  for (let w = 1; w <= weeks; w++) {
    const newPlayers = i.seeded + paid + rounds * i.sharesPerRound * i.clicksPerShare * i.conversion;
    daily = daily * i.retention + newPlayers / 7;
    rounds = daily * 7;
    out.push({ week: w, newPlayers, dailyPlayers: daily, rounds });
  }
  return out;
}

/**
 * New players each daily player creates per week through shares.
 * A daily player plays 7 rounds a week. Above 1, the game grows on its own.
 */
export function viralFactor(i: ForecastInputs): number {
  return 7 * i.sharesPerRound * i.clicksPerShare * i.conversion;
}

export type SliderKey = 'seeded' | 'sharesPerRound' | 'clicksPerShare' | 'conversion' | 'retention' | 'paidSpend';
export const SLIDERS: SliderKey[] = ['seeded', 'sharesPerRound', 'clicksPerShare', 'conversion', 'retention', 'paidSpend'];

export interface Sensitivity {
  key: SliderKey;
  /** Change in week 20 daily players when the slider is nudged up 10%. */
  delta: number;
}

/** For each slider, how much a 10% nudge moves week 20. Sorted biggest first. */
export function sensitivity(i: ForecastInputs, weeks = WEEKS): Sensitivity[] {
  const base = runForecast(i, weeks)[weeks].dailyPlayers;
  return SLIDERS.map((key) => {
    const nudged = { ...i, [key]: i[key] * 1.1 };
    if (key === 'retention') nudged.retention = Math.min(nudged.retention, 0.99);
    return { key, delta: runForecast(nudged, weeks)[weeks].dailyPlayers - base };
  }).sort((a, b) => b.delta - a.delta);
}
