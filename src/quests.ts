// Every quest in the campaign, from section 5 of CAMPAIGN_MODE_SPEC.md.
// Quests live in code so they are version controlled; completions live in the database.

export type Category = 'Product' | 'Seeding' | 'Video' | 'Creators' | 'Press' | 'Paid' | 'Analytics';
export type QuestType = 'one' | 'count' | 'repeat' | 'daily' | 'weekly' | 'gate';
export type ProofKind = 'link' | 'screenshot' | 'number' | 'cost';
export type Owner = 'Ryan' | 'Myles' | 'Both';
/** 0 means the quest is available in every phase (anytime quests and dailies). */
export type PhaseId = 0 | 1 | 2 | 3;

export interface Quest {
  id: string;
  phase: PhaseId;
  category: Category;
  title: string;
  description: string;
  type: QuestType;
  xp: number;
  /** Count quests: how many completions finish it. */
  target?: number;
  /** Allowed proof kinds. At least one must be filled in (a note is always optional). */
  proof: ProofKind[];
  /** Proof kinds that must be filled in, on top of "at least one". */
  mustHave?: ProofKind[];
  /** Label for the number field, for example "views". */
  numberLabel?: string;
  /** Show a payee field (paid quests). */
  payee?: boolean;
  /** Counts toward the phase gate. */
  required: boolean;
  owner: Owner;
  /** XP is split evenly between both players by default. */
  together?: boolean;
  /** Dailies: the most completions per player per day. Unset means no limit. */
  maxPerDay?: number;
}

/** Golf names for quest sizes: big product quests are drives, outreach is approach, habits are putts. */
export function shotKind(q: Quest): 'Drive' | 'Approach' | 'Putt' | 'Boss' {
  if (q.type === 'gate') return 'Boss';
  if (q.type === 'daily' || q.type === 'weekly') return 'Putt';
  if (q.category === 'Product' || q.category === 'Analytics') return 'Drive';
  return 'Approach';
}

export const QUESTS: Quest[] = [
  // Hole 1: Fix the leaks
  {
    id: 'h1_domain_review', phase: 1, category: 'Product', title: 'Get the domain reviewed',
    description: 'Submit 1shotgolf.com for review to the major web filter companies, and log each confirmation.',
    type: 'count', target: 6, xp: 40, proof: ['screenshot'], required: true, owner: 'Ryan',
  },
  {
    id: 'h1_netlify_links', phase: 1, category: 'Seeding', title: 'Point links at Netlify',
    description: 'Point every share link and bio link to 1shotgolf.netlify.app until the domain clears.',
    type: 'one', xp: 80, proof: ['link'], required: true, owner: 'Ryan',
  },
  {
    id: 'h1_putting_fix', phase: 1, category: 'Product', title: 'Fix the steep cup bug',
    description: 'Fix the steep cup bug and pass the putting check script. Link the commit.',
    type: 'one', xp: 200, proof: ['link'], required: true, owner: 'Ryan',
  },
  {
    id: 'h1_friend_groups', phase: 1, category: 'Product', title: 'Ship friend groups',
    description: 'Ship friend groups and private leagues with an invite link and a group board.',
    type: 'one', xp: 400, proof: ['link'], required: true, owner: 'Ryan',
  },
  {
    id: 'h1_reminders', phase: 1, category: 'Product', title: 'Ship reminders',
    description: 'Ship optional reminders (email or web push) at a time each player picks.',
    type: 'one', xp: 250, proof: ['link'], required: true, owner: 'Ryan',
  },
  {
    id: 'h1_share_rank', phase: 1, category: 'Product', title: 'Add rank to share text',
    description: 'Add a rank line ("Better than 84% of players") and a tier name to the share text.',
    type: 'one', xp: 120, proof: ['screenshot'], required: true, owner: 'Ryan',
  },
  {
    id: 'h1_analytics', phase: 1, category: 'Analytics', title: 'Track the six metrics',
    description: 'Track the six campaign metrics in the game, including a ref tag on shared links.',
    type: 'one', xp: 250, proof: ['screenshot'], required: true, owner: 'Ryan',
  },
  {
    id: 'h1_social_accounts', phase: 1, category: 'Video', title: 'Claim the handles',
    description: 'Claim the One Shot Golf handle on TikTok, Instagram and YouTube.',
    type: 'one', xp: 60, proof: ['link'], required: false, owner: 'Myles',
  },
  {
    id: 'h1_post_launch_ads', phase: 1, category: 'Video', title: 'Post the six launch ads',
    description: 'Post the six finished ads.',
    type: 'count', target: 6, xp: 30, proof: ['link', 'number'], numberLabel: 'views', required: false, owner: 'Myles',
  },
  {
    id: 'h1_golf_crews', phase: 1, category: 'Seeding', title: 'Sign a golf crew',
    description: 'Get a golf crew (league, outing group or club team) playing daily in a group.',
    type: 'count', target: 3, xp: 100, proof: ['screenshot'], required: false, owner: 'Myles',
  },
  {
    id: 'h1_finals_week', phase: 1, category: 'Seeding', title: 'Finals week push',
    description: 'Finals week push at Bentley (Dec 7 to 18): share in class and dorm group chats.',
    type: 'one', xp: 120, proof: ['screenshot'], required: false, owner: 'Both',
  },

  // Hole 2: Own the campus
  {
    id: 'h2_relaunch', phase: 2, category: 'Seeding', title: 'Back to school relaunch',
    description: 'Back to school relaunch at Bentley: a post, a classroom style UGC video and a group chat blast.',
    type: 'one', xp: 200, proof: ['link'], required: true, owner: 'Both',
  },
  {
    id: 'h2_ambassadors', phase: 2, category: 'Seeding', title: 'Sign a Bentley ambassador',
    description: 'Sign Bentley ambassadors (club golf, Greek life, dorms, teams). Put the name and group in the note.',
    type: 'count', target: 8, xp: 60, proof: ['link', 'screenshot'], required: true, owner: 'Myles',
  },
  {
    id: 'h2_campus_board', phase: 2, category: 'Product', title: 'Launch the campus board',
    description: 'Launch a Bentley campus leaderboard and a weekly top 10 shout out.',
    type: 'one', xp: 250, proof: ['link'], required: true, owner: 'Ryan',
  },
  {
    id: 'h2_new_schools', phase: 2, category: 'Seeding', title: 'Open a new school',
    description: 'Get a new school with at least one ambassador and an active campus board.',
    type: 'count', target: 5, xp: 150, proof: ['link'], required: true, owner: 'Myles',
  },
  {
    id: 'h2_result_clip', phase: 2, category: 'Product', title: 'Ship the result card and clip',
    description: 'Ship the shareable result card image and auto clip of the best shot.',
    type: 'one', xp: 400, proof: ['link'], required: true, owner: 'Ryan',
  },
  {
    id: 'h2_creator_dms', phase: 2, category: 'Creators', title: 'DM a golf creator',
    description: 'DM a golf micro creator (10k to 200k followers) with the day\'s hole as a challenge.',
    type: 'count', target: 30, xp: 10, proof: ['link'], required: false, owner: 'Myles',
  },
  {
    id: 'h2_creator_posts', phase: 2, category: 'Creators', title: 'A creator posts',
    description: 'A creator posts about One Shot Golf. Add the cost if it was paid.',
    type: 'repeat', xp: 150, proof: ['link', 'number', 'cost'], numberLabel: 'views', payee: true, required: false, owner: 'Myles',
  },
  {
    id: 'h2_streamer_pitch', phase: 2, category: 'Creators', title: 'Pitch a streamer',
    description: 'Pitch a streamer on a 3 minute stream segment.',
    type: 'count', target: 10, xp: 15, proof: ['link'], required: false, owner: 'Myles',
  },
  {
    id: 'h2_reddit', phase: 2, category: 'Seeding', title: 'Post on Reddit',
    description: 'Post as the maker in r/golf, r/WebGames or a school subreddit.',
    type: 'repeat', xp: 60, proof: ['link', 'number'], numberLabel: 'upvotes', required: false, owner: 'Ryan',
  },
  {
    id: 'h2_streak_badges', phase: 2, category: 'Product', title: 'Ship streaks and badges',
    description: 'Ship streak counters and milestone badges in the game.',
    type: 'one', xp: 200, proof: ['screenshot'], required: false, owner: 'Ryan',
  },
  {
    id: 'h2_hole_variety', phase: 2, category: 'Product', title: 'Add par 3s and par 4s',
    description: 'Add par 3s and par 4s to the daily schedule.',
    type: 'one', xp: 250, proof: ['link'], required: false, owner: 'Ryan',
  },

  // Hole 3: Go wide
  {
    id: 'h3_press_pitch', phase: 3, category: 'Press', title: 'Pitch the press',
    description: 'Pitch golf and gaming press. Start with MyGolfSpy, PC Gamer and Dexerto, which covered rival golf dailies.',
    type: 'count', target: 10, xp: 30, proof: ['link', 'screenshot'], required: true, owner: 'Myles',
  },
  {
    id: 'h3_product_hunt', phase: 3, category: 'Press', title: 'Launch on Product Hunt',
    description: 'Launch on Product Hunt.',
    type: 'one', xp: 250, proof: ['link', 'number'], numberLabel: 'upvotes', required: true, owner: 'Ryan',
  },
  {
    id: 'h3_bracket', phase: 3, category: 'Seeding', title: 'Campus vs campus bracket',
    description: 'Run a campus vs campus bracket event.',
    type: 'one', xp: 400, proof: ['link', 'number'], numberLabel: 'schools', required: true, owner: 'Both',
  },
  {
    id: 'h3_major_week', phase: 3, category: 'Seeding', title: 'Major week famous hole',
    description: 'Run a famous hole event during the first major\'s week in April, using descriptive credits and no tournament logos.',
    type: 'one', xp: 300, proof: ['link'], required: true, owner: 'Both',
  },
  {
    id: 'h3_press_hit', phase: 3, category: 'Press', title: 'Article goes live',
    description: 'An article about One Shot Golf goes live.',
    type: 'repeat', xp: 300, proof: ['link'], required: false, owner: 'Myles',
  },
  {
    id: 'h3_wordle_lists', phase: 3, category: 'Press', title: 'Get on a Wordle list',
    description: 'Get listed in a "games like Wordle" roundup or a daily game directory.',
    type: 'repeat', xp: 40, proof: ['link'], required: false, owner: 'Myles',
  },
  {
    id: 'h3_paid_boost', phase: 3, category: 'Paid', title: 'Boost a top video',
    description: 'Boost a top organic video. Log the cost and the new players it brought in.',
    type: 'repeat', xp: 80, proof: ['link', 'cost', 'number'], mustHave: ['cost'], numberLabel: 'new players',
    required: false, owner: 'Myles',
  },
  {
    id: 'h3_paid_extras', phase: 3, category: 'Product', title: 'Test a paid extra',
    description: 'Test an optional paid extra (archive, unlimited practice or golfer skins) while the daily stays free.',
    type: 'one', xp: 250, proof: ['link'], required: false, owner: 'Ryan',
  },

  // Dailies (every phase)
  {
    id: 'daily_chat_share', phase: 0, category: 'Seeding', title: 'Drop today\'s score in a chat',
    description: 'Drop today\'s score in at least one group chat.',
    type: 'daily', xp: 10, proof: ['screenshot', 'link'], required: false, owner: 'Both', maxPerDay: 1,
  },
  {
    id: 'daily_video', phase: 0, category: 'Video', title: 'Post a video',
    description: 'Post one video. Aim for 2 to 3 a day from Hole 2 on; each one counts. Log views later from the feed.',
    type: 'daily', xp: 20, proof: ['link'], numberLabel: 'views', required: false, owner: 'Both',
  },

  // Anytime quests
  {
    id: 'any_paid_creator', phase: 0, category: 'Paid', title: 'Pay a creator',
    description: 'Pay a person or creator to post or play. Always creates an expense.',
    type: 'repeat', xp: 60, proof: ['cost', 'link', 'number'], mustHave: ['cost'], numberLabel: 'new players', payee: true,
    required: false, owner: 'Myles',
  },
  {
    id: 'any_weekly_metrics', phase: 0, category: 'Analytics', title: 'Enter this week\'s metrics',
    description: 'Enter this week\'s six metrics in Metrics HQ. Logged for you when you save the week.',
    type: 'weekly', xp: 50, proof: ['number'], numberLabel: 'daily players', required: false, owner: 'Ryan',
  },
  {
    id: 'any_retro', phase: 0, category: 'Analytics', title: 'Weekly retro',
    description: 'A 15 minute weekly review together: what worked and what to change. Write it in the note.',
    type: 'weekly', xp: 40, proof: [], required: false, owner: 'Both', together: true,
  },

  // Boss quests: checked against metrics, claimed once the gate is cleared.
  {
    id: 'h1_gate', phase: 1, category: 'Analytics', title: 'Green: 20% back on day 7',
    description: '20% of new players back on day 7, plus friend groups and reminders shipped.',
    type: 'gate', xp: 500, proof: [], required: false, owner: 'Both', together: true,
  },
  {
    id: 'h2_gate', phase: 2, category: 'Analytics', title: 'Green: shares drive growth',
    description: '1 share for every 3 rounds, and half of new players coming from shared links.',
    type: 'gate', xp: 500, proof: [], required: false, owner: 'Both', together: true,
  },
  {
    id: 'h3_gate', phase: 3, category: 'Analytics', title: 'Green: growing on its own',
    description: 'Daily players growing every week without depending on paid ads.',
    type: 'gate', xp: 500, proof: [], required: false, owner: 'Both', together: true,
  },
];

export const QUEST_BY_ID: Record<string, Quest> = Object.fromEntries(QUESTS.map((q) => [q.id, q]));

export const CATEGORIES: Category[] = ['Product', 'Seeding', 'Video', 'Creators', 'Press', 'Paid', 'Analytics'];

/** Quests that show on a phase's board: that phase's own quests plus dailies and anytime quests. */
export function questsForPhase(phase: 1 | 2 | 3): Quest[] {
  return QUESTS.filter((q) => q.phase === phase || q.phase === 0);
}

/** Quests whose views count as a "logged video" for the Viral and Going Pro badges. */
export const VIDEO_QUESTS = new Set(['daily_video', 'h1_post_launch_ads', 'h2_creator_posts']);
