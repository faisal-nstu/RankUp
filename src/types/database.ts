export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Profile {
  id: string; // matches auth.users.id
  email: string | null;
  display_name: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Group {
  id: string;
  name: string;
  description: string | null;
  invite_code: string;
  created_by: string;
  created_at: string;
}

export type GroupRole = 'admin' | 'member';

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  role: GroupRole;
  joined_at: string;
  profile?: Profile;
}

export type SessionStatus = 'pending' | 'approved' | 'rejected';

export interface Session {
  id: string;
  group_id: string;
  session_date: string; // YYYY-MM-DD
  created_by: string;
  total_matches: number;
  status: SessionStatus;
  rejection_reason: string | null;
  submitted_at: string;
  updated_at: string;
  // Joins
  creator?: Profile;
  results?: SessionResult[];
  votes?: SessionVote[];
}

export interface SessionResult {
  id: string;
  session_id: string;
  user_id: string;
  wins: number;
  profile?: Profile;
}

export type VoteType = 'approve' | 'reject';

export interface SessionVote {
  id: string;
  session_id: string;
  user_id: string;
  vote: VoteType;
  voted_at: string;
  profile?: Profile;
}

export interface AuditLog {
  id: string;
  group_id: string;
  session_id: string | null;
  user_id: string;
  action: string;
  details: Record<string, any>;
  created_at: string;
  profile?: Profile;
}

export interface LeaderboardEntry {
  rank: number;
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  total_wins: number;
  total_matches: number;
  total_sessions: number;
  win_rate: number;
  current_streak: number;
}

export interface PlayerStats {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  total_wins: number;
  total_sessions: number;
  total_matches: number;
  win_rate: number;
  current_streak: number;
  best_session_wins: number;
}
