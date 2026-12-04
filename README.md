# One Shot Golf: Campaign Mode

A private, game style site where Ryan and Myles run the One Shot Golf go to market plan. Real actions are quests, proof earns XP, metrics clear the gates, and a simulator shows where the numbers are heading. The full spec is in `CAMPAIGN_MODE_SPEC.md` in the Daily Golf Game folder.

Stack: Vite, React, TypeScript, Supabase (its own project, separate from the game), Netlify.

## Run it locally

```bash
npm install
npm run dev
```

With no `.env.local`, the app runs in **demo mode**: pick Ryan or Myles and everything is saved in that browser only. That is handy for trying it before Supabase is set up.

```bash
npm test
```

runs the unit tests for XP, bonus rules, levels, streaks, gates, badges and the forecast model.

## Set up Supabase (once)

1. Create a **new** Supabase project just for the campaign. Do not reuse the game's project.
2. Open SQL Editor and run, in order:
   1. `supabase/schema.sql`
   2. `supabase/policies.sql` (turns on Row Level Security for every table and creates the private `proofs` bucket)
3. Authentication > Sign In / Providers: turn **off** "Allow new users to sign up".
4. Authentication > Users > Add user: create Ryan's and Myles's accounts with email and password (tick "Auto confirm").
5. Open `supabase/seed_team.sql`, put in the two emails, and run it. This adds both people to `team_members`. Nobody else can read or write anything.
6. Project Settings > API: copy the Project URL and the **anon** public key into `.env.local`:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=...
```

Never put the service role key in this app.

## Deploy to Netlify

1. Netlify > Add new site > Import an existing project > GitHub > `GolfGame-Campaign`.
2. Build command `npm run build`, publish folder `dist` (both already set in `netlify.toml`, which also makes every route serve `index.html`).
3. Site settings > Environment variables: add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then redeploy.
4. Back in Supabase, Authentication > URL Configuration: set the Site URL to the Netlify address.
5. Sign in as both players. Then check that a third account gets "That account isn't on the team."

## Where things live

| File | What it holds |
| --- | --- |
| `src/quests.ts` | Every quest (edit owners, XP and proof here) |
| `src/phases.ts` | Hole dates and gate rules |
| `src/xp.ts` | XP, early bird and Major day bonuses, levels, streaks |
| `src/badges.ts` | Badge rules |
| `src/forecast.ts` | The growth simulator |
| `src/api.ts` | Supabase calls, plus the local demo store |
| `src/screens/` | Clubhouse, Course, Quests, Metrics HQ, Budget, Forecast, Player card, Activity |
| `supabase/` | Schema, security policies and the team seed |

## Choices made beyond the spec

* **Major days** are stored in an extra `major_days` table so both phones agree on which day is doubled.
* **Bonuses stack:** an early bird quest on a Major day earns 1.5 × 2 = 3× XP.
* **Hole 3's gate** ("growing every week") is read as 4 weeks in a row of rising daily players.
* **Boss quests:** each hole has a 500 XP boss quest, split between both players, that can be claimed once the gate is cleared.
* **Suggested owners** are a first guess: product work to Ryan, outreach to Myles, events to both. Change them in `src/quests.ts`.
* **Views later:** open a video in Activity, tap Comment, and update its views. That is what the Viral and Going Pro badges read.
