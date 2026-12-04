// The data layer. Talks to Supabase when it's configured; otherwise runs a local demo
// (saved in this browser only) so the app can be tried before the backend exists.
import { supabase } from './supabase';
import type {
  BadgeRow, CommentRow, Completion, Expense, GateOverride, MajorDay, MetricsRow, TeamMember,
} from './types';

export interface AllData {
  team: TeamMember[];
  completions: Completion[];
  metrics: MetricsRow[];
  expenses: Expense[];
  budget: number;
  overrides: GateOverride[];
  badges: BadgeRow[];
  comments: CommentRow[];
  majors: MajorDay[];
}

export const DEMO = supabase == null;

type New<T> = Omit<T, 'id' | 'created_at'> & Partial<Pick<T & { id: string; created_at: string }, 'id' | 'created_at'>>;

function fail(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

// ---------- Auth ----------

export async function currentUserId(): Promise<string | null> {
  if (!supabase) return localStorage.getItem('demo_user');
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export function onAuthChange(cb: () => void): () => void {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange(() => cb());
  return () => data.subscription.unsubscribe();
}

export async function signIn(email: string, password: string) {
  if (!supabase) {
    localStorage.setItem('demo_user', email);
    return;
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  fail(error);
}

export async function signOut() {
  if (!supabase) localStorage.removeItem('demo_user');
  else await supabase.auth.signOut();
}

// ---------- Demo store ----------

const DEMO_KEY = 'campaign_demo_v1';
export const DEMO_TEAM: TeamMember[] = [
  { user_id: 'demo-ryan', display_name: 'Ryan', color: '#B5F02A' },
  { user_id: 'demo-myles', display_name: 'Myles', color: '#F26D7D' },
];

function demoLoad(): AllData {
  const raw = localStorage.getItem(DEMO_KEY);
  if (raw) return JSON.parse(raw) as AllData;
  return {
    team: DEMO_TEAM, completions: [], metrics: [], expenses: [], budget: 500,
    overrides: [], badges: [], comments: [], majors: [],
  };
}
function demoSave(d: AllData) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(d));
}
function demoMut(fn: (d: AllData) => void) {
  const d = demoLoad();
  fn(d);
  demoSave(d);
}
const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();

// ---------- Reads ----------

export async function loadAll(): Promise<AllData> {
  if (!supabase) return demoLoad();
  const s = supabase;
  const [team, completions, metrics, expenses, budget, overrides, badges, comments, majors] = await Promise.all([
    s.from('team_members').select('*'),
    s.from('completions').select('*').order('completed_at', { ascending: false }),
    s.from('metrics').select('*').order('week_start'),
    s.from('expenses').select('*').order('paid_at', { ascending: false }),
    s.from('budget').select('*').eq('id', 1).maybeSingle(),
    s.from('gate_overrides').select('*').order('created_at', { ascending: false }),
    s.from('badges').select('*'),
    s.from('comments').select('*').order('created_at'),
    s.from('major_days').select('*'),
  ]);
  for (const r of [team, completions, metrics, expenses, budget, overrides, badges, comments, majors]) fail(r.error);
  return {
    team: team.data ?? [], completions: completions.data ?? [], metrics: metrics.data ?? [],
    expenses: expenses.data ?? [], budget: Number(budget.data?.total_usd ?? 0),
    overrides: overrides.data ?? [], badges: badges.data ?? [], comments: comments.data ?? [],
    majors: majors.data ?? [],
  };
}

// ---------- Writes ----------

export async function addCompletion(row: Omit<Completion, 'id' | 'completed_at'>): Promise<Completion> {
  if (!supabase) {
    const c: Completion = { ...row, id: uid(), completed_at: now() };
    demoMut((d) => d.completions.unshift(c));
    return c;
  }
  const { data, error } = await supabase.from('completions').insert(row).select().single();
  fail(error);
  return data as Completion;
}

export async function updateCompletion(id: string, patch: Partial<Completion>) {
  if (!supabase) return demoMut((d) => {
    const c = d.completions.find((x) => x.id === id);
    if (c) Object.assign(c, patch);
  });
  const { error } = await supabase.from('completions').update(patch).eq('id', id);
  fail(error);
}

export async function addExpense(row: Omit<Expense, 'id' | 'paid_at'>) {
  if (!supabase) return demoMut((d) => d.expenses.unshift({ ...row, id: uid(), paid_at: now() }));
  const { error } = await supabase.from('expenses').insert(row);
  fail(error);
}

export async function setBudget(total: number) {
  if (!supabase) return demoMut((d) => { d.budget = total; });
  const { error } = await supabase.from('budget').upsert({ id: 1, total_usd: total });
  fail(error);
}

export async function saveMetrics(row: New<MetricsRow>) {
  if (!supabase) return demoMut((d) => {
    const i = d.metrics.findIndex((m) => m.week_start === row.week_start);
    const full = { id: uid(), created_at: now(), ...row } as MetricsRow;
    if (i >= 0) d.metrics[i] = { ...d.metrics[i], ...row };
    else d.metrics.push(full);
    d.metrics.sort((a, b) => a.week_start.localeCompare(b.week_start));
  });
  const { error } = await supabase.from('metrics').upsert(row, { onConflict: 'week_start' });
  fail(error);
}

export async function addOverride(row: { phase: number; reason: string; user_id: string }) {
  if (!supabase) return demoMut((d) => d.overrides.unshift({ ...row, id: uid(), created_at: now() }));
  const { error } = await supabase.from('gate_overrides').insert(row);
  fail(error);
}

export async function addBadges(rows: { user_id: string; badge_id: string }[]) {
  if (!rows.length) return;
  if (!supabase) return demoMut((d) => {
    for (const r of rows) {
      if (!d.badges.some((b) => b.user_id === r.user_id && b.badge_id === r.badge_id)) {
        d.badges.push({ ...r, earned_at: now() });
      }
    }
  });
  const { error } = await supabase.from('badges').upsert(rows, { onConflict: 'user_id,badge_id', ignoreDuplicates: true });
  fail(error);
}

export async function addComment(row: { completion_id: string; user_id: string; body: string }) {
  if (!supabase) return demoMut((d) => d.comments.push({ ...row, id: uid(), created_at: now() }));
  const { error } = await supabase.from('comments').insert(row);
  fail(error);
}

export async function callMajor(row: { day: string; week_start: string; called_by: string }) {
  if (!supabase) return demoMut((d) => d.majors.push({ ...row, created_at: now() }));
  const { error } = await supabase.from('major_days').insert(row);
  fail(error);
}

// ---------- Storage ----------

export async function uploadProof(file: File, userId: string): Promise<string> {
  const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${userId}/${uid()}.${ext}`;
  if (!supabase) {
    // Demo: keep a small data URL so the preview works offline.
    const url = await new Promise<string>((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result));
      r.onerror = () => rej(r.error);
      r.readAsDataURL(file);
    });
    try { localStorage.setItem(`demo_img_${path}`, url); } catch { /* too big for the demo store */ }
    return path;
  }
  const { error } = await supabase.storage.from('proofs').upload(path, file, { contentType: file.type });
  fail(error);
  return path;
}

export async function proofUrl(path: string): Promise<string | null> {
  if (!supabase) return localStorage.getItem(`demo_img_${path}`);
  const { data, error } = await supabase.storage.from('proofs').createSignedUrl(path, 3600);
  if (error) return null;
  return data.signedUrl;
}

/** Wipe the local demo data. */
export function resetDemo() {
  localStorage.removeItem(DEMO_KEY);
}
