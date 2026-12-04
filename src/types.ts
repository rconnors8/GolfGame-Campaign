// Row shapes for the Supabase tables in supabase/schema.sql.

export interface TeamMember {
  user_id: string;
  display_name: string;
  color: string;
}

export interface Completion {
  id: string;
  quest_id: string;
  phase: number;
  user_id: string;
  together: boolean;
  xp: number;
  proof_link: string | null;
  proof_image_path: string | null;
  proof_number: number | null;
  cost_usd: number | null;
  note: string | null;
  completed_at: string;
}

export interface MetricsRow {
  id: string;
  week_start: string;
  day7_return_pct: number | null;
  shares_per_round: number | null;
  from_shares_pct: number | null;
  daily_players: number | null;
  active_groups: number | null;
  video_views: number | null;
  note: string | null;
  entered_by: string | null;
  created_at: string;
}

export interface Expense {
  id: string;
  completion_id: string | null;
  category: string;
  payee: string | null;
  amount_usd: number;
  new_players: number | null;
  receipt_path: string | null;
  paid_by: string | null;
  paid_at: string;
}

export interface GateOverride {
  id: string;
  phase: number;
  reason: string;
  user_id: string | null;
  created_at: string;
}

export interface BadgeRow {
  user_id: string;
  badge_id: string;
  earned_at: string;
}

export interface CommentRow {
  id: string;
  completion_id: string;
  user_id: string;
  body: string;
  created_at: string;
}

export interface MajorDay {
  day: string;
  week_start: string;
  called_by: string | null;
  created_at: string;
}
