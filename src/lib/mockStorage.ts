import { Profile, Group, GroupMember, Session, SessionResult, SessionVote, AuditLog, LeaderboardEntry, PlayerStats } from '../types/database';

export interface MockState {
  profiles: Profile[];
  groups: Group[];
  groupMembers: GroupMember[];
  sessions: Session[];
  sessionResults: SessionResult[];
  sessionVotes: SessionVote[];
  auditLogs: AuditLog[];
}

const STORAGE_KEY = 'uno_league_local_state_v1';

const INITIAL_PROFILES: Profile[] = [
  {
    id: 'u-faisal',
    email: 'faisal@unoleague.app',
    display_name: 'Faisal',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Faisal',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'u-rahim',
    email: 'rahim@unoleague.app',
    display_name: 'Rahim',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Rahim',
    created_at: new Date(Date.now() - 28 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'u-sakib',
    email: 'sakib@unoleague.app',
    display_name: 'Sakib',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Sakib',
    created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'u-tanvir',
    email: 'tanvir@unoleague.app',
    display_name: 'Tanvir',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Tanvir',
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
];

const INITIAL_GROUP: Group = {
  id: 'g-champions',
  name: 'UNO Champions League',
  description: 'Official Friday Night UNO Championship & Win Tracker',
  invite_code: 'UNO2026',
  created_by: 'u-faisal',
  created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
};

const INITIAL_MEMBERS: GroupMember[] = [
  { id: 'gm-1', group_id: INITIAL_GROUP.id, user_id: 'u-faisal', role: 'admin', joined_at: new Date(Date.now() - 30 * 86400000).toISOString() },
  { id: 'gm-2', group_id: INITIAL_GROUP.id, user_id: 'u-rahim', role: 'member', joined_at: new Date(Date.now() - 28 * 86400000).toISOString() },
  { id: 'gm-3', group_id: INITIAL_GROUP.id, user_id: 'u-sakib', role: 'member', joined_at: new Date(Date.now() - 25 * 86400000).toISOString() },
  { id: 'gm-4', group_id: INITIAL_GROUP.id, user_id: 'u-tanvir', role: 'member', joined_at: new Date(Date.now() - 20 * 86400000).toISOString() },
];

// Initial Approved Session (Nov 24)
const S1_ID = 's-nov24';
const S2_ID = 's-nov30-pending';

const INITIAL_SESSIONS: Session[] = [
  {
    id: S1_ID,
    group_id: INITIAL_GROUP.id,
    session_date: '2026-11-24',
    created_by: 'u-faisal',
    total_matches: 11,
    status: 'approved',
    rejection_reason: null,
    submitted_at: new Date(Date.now() - 6 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 6 * 86400000).toISOString(),
  },
  {
    id: S2_ID,
    group_id: INITIAL_GROUP.id,
    session_date: '2026-11-30',
    created_by: 'u-faisal',
    total_matches: 11,
    status: 'pending',
    rejection_reason: null,
    submitted_at: new Date(Date.now() - 3 * 3600000).toISOString(),
    updated_at: new Date(Date.now() - 3 * 3600000).toISOString(),
  }
];

const INITIAL_RESULTS: SessionResult[] = [
  // Session 1 (Approved)
  { id: 'r1', session_id: S1_ID, user_id: 'u-faisal', wins: 5 },
  { id: 'r2', session_id: S1_ID, user_id: 'u-rahim', wins: 3 },
  { id: 'r3', session_id: S1_ID, user_id: 'u-sakib', wins: 2 },
  { id: 'r4', session_id: S1_ID, user_id: 'u-tanvir', wins: 1 },

  // Session 2 (Pending example from user prompt)
  { id: 'r5', session_id: S2_ID, user_id: 'u-faisal', wins: 5 },
  { id: 'r6', session_id: S2_ID, user_id: 'u-rahim', wins: 3 },
  { id: 'r7', session_id: S2_ID, user_id: 'u-sakib', wins: 2 },
  { id: 'r8', session_id: S2_ID, user_id: 'u-tanvir', wins: 1 },
];

const INITIAL_VOTES: SessionVote[] = [
  // Rahim voted approve on Session 2
  { id: 'v1', session_id: S2_ID, user_id: 'u-rahim', vote: 'approve', voted_at: new Date(Date.now() - 1 * 3600000).toISOString() }
];

const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log-1',
    group_id: INITIAL_GROUP.id,
    session_id: S1_ID,
    user_id: 'u-faisal',
    action: 'session_approved',
    details: { note: 'Historical session imported and approved' },
    created_at: new Date(Date.now() - 6 * 86400000).toISOString(),
  },
  {
    id: 'log-2',
    group_id: INITIAL_GROUP.id,
    session_id: S2_ID,
    user_id: 'u-faisal',
    action: 'session_created',
    details: { total_matches: 11, session_date: '2026-11-30' },
    created_at: new Date(Date.now() - 3 * 3600000).toISOString(),
  },
  {
    id: 'log-3',
    group_id: INITIAL_GROUP.id,
    session_id: S2_ID,
    user_id: 'u-rahim',
    action: 'vote_cast',
    details: { vote: 'approve', eligible_voters: 3, approvals: 1, rejections: 0 },
    created_at: new Date(Date.now() - 1 * 3600000).toISOString(),
  }
];

export class MockStorageEngine {
  private static getState(): MockState {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial: MockState = {
        profiles: INITIAL_PROFILES,
        groups: [INITIAL_GROUP],
        groupMembers: INITIAL_MEMBERS,
        sessions: INITIAL_SESSIONS,
        sessionResults: INITIAL_RESULTS,
        sessionVotes: INITIAL_VOTES,
        auditLogs: INITIAL_AUDIT_LOGS,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return {
        profiles: INITIAL_PROFILES,
        groups: [INITIAL_GROUP],
        groupMembers: INITIAL_MEMBERS,
        sessions: INITIAL_SESSIONS,
        sessionResults: INITIAL_RESULTS,
        sessionVotes: INITIAL_VOTES,
        auditLogs: INITIAL_AUDIT_LOGS,
      };
    }
  }

  private static saveState(state: MockState) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  static reset() {
    localStorage.removeItem(STORAGE_KEY);
  }

  // --- Profiles & Members ---
  static getProfiles(): Profile[] {
    return this.getState().profiles;
  }

  static getProfile(id: string): Profile | undefined {
    return this.getState().profiles.find(p => p.id === id);
  }

  static updateProfile(id: string, updates: Partial<Profile>): Profile {
    const state = this.getState();
    const idx = state.profiles.findIndex(p => p.id === id);
    if (idx !== -1) {
      state.profiles[idx] = { ...state.profiles[idx], ...updates, updated_at: new Date().toISOString() };
      this.saveState(state);
      return state.profiles[idx];
    }
    throw new Error('Profile not found');
  }

  static getGroups(): Group[] {
    return this.getState().groups;
  }

  static getGroup(id: string): Group | undefined {
    return this.getState().groups.find(g => g.id === id);
  }

  static getGroupMembers(groupId: string): GroupMember[] {
    const state = this.getState();
    const members = state.groupMembers.filter(m => m.group_id === groupId);
    return members.map(m => ({
      ...m,
      profile: state.profiles.find(p => p.id === m.user_id),
    }));
  }

  static createGroup(name: string, description: string, userId: string): Group {
    const state = this.getState();
    const newGroup: Group = {
      id: 'g-' + Math.random().toString(36).substring(2, 9),
      name,
      description,
      invite_code: 'UNO' + Math.floor(1000 + Math.random() * 9000),
      created_by: userId,
      created_at: new Date().toISOString(),
    };
    state.groups.push(newGroup);
    state.groupMembers.push({
      id: 'gm-' + Math.random().toString(36).substring(2, 9),
      group_id: newGroup.id,
      user_id: userId,
      role: 'admin',
      joined_at: new Date().toISOString(),
    });
    this.saveState(state);
    return newGroup;
  }

  static joinGroupByInvite(code: string, userId: string): Group {
    const state = this.getState();
    const group = state.groups.find(g => g.invite_code.toUpperCase() === code.trim().toUpperCase());
    if (!group) throw new Error('Invalid invitation code');

    const alreadyMember = state.groupMembers.some(m => m.group_id === group.id && m.user_id === userId);
    if (!alreadyMember) {
      state.groupMembers.push({
        id: 'gm-' + Math.random().toString(36).substring(2, 9),
        group_id: group.id,
        user_id: userId,
        role: 'member',
        joined_at: new Date().toISOString(),
      });
      state.auditLogs.unshift({
        id: 'log-' + Math.random().toString(36).substring(2, 9),
        group_id: group.id,
        session_id: null,
        user_id: userId,
        action: 'joined_group',
        details: { invite_code: code },
        created_at: new Date().toISOString(),
      });
      this.saveState(state);
    }
    return group;
  }

  static leaveGroup(groupId: string, userId: string) {
    const state = this.getState();
    state.groupMembers = state.groupMembers.filter(m => !(m.group_id === groupId && m.user_id === userId));
    this.saveState(state);
  }

  // --- Sessions ---
  static getSessions(groupId: string): Session[] {
    const state = this.getState();
    const sessions = state.sessions
      .filter(s => s.group_id === groupId)
      .sort((a, b) => new Date(b.session_date).getTime() - new Date(a.session_date).getTime());

    return sessions.map(s => {
      const results = state.sessionResults
        .filter(r => r.session_id === s.id)
        .map(r => ({
          ...r,
          profile: state.profiles.find(p => p.id === r.user_id),
        }));

      const votes = state.sessionVotes
        .filter(v => v.session_id === s.id)
        .map(v => ({
          ...v,
          profile: state.profiles.find(p => p.id === v.user_id),
        }));

      return {
        ...s,
        creator: state.profiles.find(p => p.id === s.created_by),
        results,
        votes,
      };
    });
  }

  static getSession(id: string): Session | undefined {
    const state = this.getState();
    const s = state.sessions.find(x => x.id === id);
    if (!s) return undefined;

    const results = state.sessionResults
      .filter(r => r.session_id === s.id)
      .map(r => ({
        ...r,
        profile: state.profiles.find(p => p.id === r.user_id),
      }));

    const votes = state.sessionVotes
      .filter(v => v.session_id === s.id)
      .map(v => ({
        ...v,
        profile: state.profiles.find(p => p.id === v.user_id),
      }));

    return {
      ...s,
      creator: state.profiles.find(p => p.id === s.created_by),
      results,
      votes,
    };
  }

  static checkDuplicateSession(groupId: string, date: string, participantIds: string[]): Session | null {
    const state = this.getState();
    const existing = state.sessions.filter(s => s.group_id === groupId && s.session_date === date);
    
    for (const session of existing) {
      const sessionParticipants = state.sessionResults
        .filter(r => r.session_id === session.id)
        .map(r => r.user_id);
      
      const intersection = sessionParticipants.filter(id => participantIds.includes(id));
      if (intersection.length > 0) {
        return session;
      }
    }
    return null;
  }

  static recordSession(
    groupId: string,
    creatorId: string,
    sessionDate: string,
    results: { userId: string; wins: number }[]
  ): Session {
    if (results.length < 2) throw new Error('At least 2 participants required');

    const totalMatches = results.reduce((sum, r) => sum + r.wins, 0);
    const state = this.getState();

    const sessionId = 's-' + Math.random().toString(36).substring(2, 9);
    const newSession: Session = {
      id: sessionId,
      group_id: groupId,
      session_date: sessionDate,
      created_by: creatorId,
      total_matches: totalMatches,
      status: 'pending',
      rejection_reason: null,
      submitted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    state.sessions.unshift(newSession);

    results.forEach(r => {
      state.sessionResults.push({
        id: 'r-' + Math.random().toString(36).substring(2, 9),
        session_id: sessionId,
        user_id: r.userId,
        wins: r.wins,
      });
    });

    state.auditLogs.unshift({
      id: 'log-' + Math.random().toString(36).substring(2, 9),
      group_id: groupId,
      session_id: sessionId,
      user_id: creatorId,
      action: 'session_created',
      details: { session_date: sessionDate, total_matches: totalMatches, participant_count: results.length },
      created_at: new Date().toISOString(),
    });

    this.saveState(state);
    return this.getSession(sessionId)!;
  }

  static reviseSession(
    sessionId: string,
    creatorId: string,
    sessionDate: string,
    results: { userId: string; wins: number }[]
  ): Session {
    const state = this.getState();
    const session = state.sessions.find(s => s.id === sessionId);
    if (!session) throw new Error('Session not found');
    if (session.created_by !== creatorId) throw new Error('Only the creator can revise this session');
    if (session.status === 'approved') throw new Error('Approved sessions cannot be modified directly');

    const totalMatches = results.reduce((sum, r) => sum + r.wins, 0);

    // Update session
    session.session_date = sessionDate;
    session.total_matches = totalMatches;
    session.status = 'pending';
    session.rejection_reason = null;
    session.updated_at = new Date().toISOString();

    // Invalidate votes
    state.sessionVotes = state.sessionVotes.filter(v => v.session_id !== sessionId);

    // Replace results
    state.sessionResults = state.sessionResults.filter(r => r.session_id !== sessionId);
    results.forEach(r => {
      state.sessionResults.push({
        id: 'r-' + Math.random().toString(36).substring(2, 9),
        session_id: sessionId,
        user_id: r.userId,
        wins: r.wins,
      });
    });

    state.auditLogs.unshift({
      id: 'log-' + Math.random().toString(36).substring(2, 9),
      group_id: session.group_id,
      session_id: sessionId,
      user_id: creatorId,
      action: 'session_revised',
      details: { session_date: sessionDate, total_matches: totalMatches, votes_invalidated: true },
      created_at: new Date().toISOString(),
    });

    this.saveState(state);
    return this.getSession(sessionId)!;
  }

  // Cast vote implementing strict approval workflow
  static castVote(sessionId: string, voterId: string, vote: 'approve' | 'reject', rejectionReason?: string) {
    const state = this.getState();
    const session = state.sessions.find(s => s.id === sessionId);
    if (!session) throw new Error('Session not found');
    if (session.status !== 'pending') throw new Error('Can only vote on pending sessions');

    // Rule: submitter cannot approve/vote on own session
    if (session.created_by === voterId) {
      throw new Error('The creator of a session cannot vote on their own submission');
    }

    // Rule: only participants can vote
    const sessionParticipants = state.sessionResults.filter(r => r.session_id === sessionId);
    const isParticipant = sessionParticipants.some(r => r.user_id === voterId);
    if (!isParticipant) {
      throw new Error('Only participants of this session are eligible to vote');
    }

    // Record or update vote
    const existingVoteIdx = state.sessionVotes.findIndex(v => v.session_id === sessionId && v.user_id === voterId);
    if (existingVoteIdx !== -1) {
      state.sessionVotes[existingVoteIdx].vote = vote;
      state.sessionVotes[existingVoteIdx].voted_at = new Date().toISOString();
    } else {
      state.sessionVotes.push({
        id: 'v-' + Math.random().toString(36).substring(2, 9),
        session_id: sessionId,
        user_id: voterId,
        vote,
        voted_at: new Date().toISOString(),
      });
    }

    // Calculate eligible voters
    // "If the submitter participated in the session, exclude them from eligible voters.
    // If they did not participate, all participants are eligible voters."
    const eligibleVoters = sessionParticipants.filter(p => p.user_id !== session.created_by);
    const eligibleCount = eligibleVoters.length;

    // Tally votes from eligible voters
    const currentVotes = state.sessionVotes.filter(
      v => v.session_id === sessionId && eligibleVoters.some(ev => ev.user_id === v.user_id)
    );
    const approveCount = currentVotes.filter(v => v.vote === 'approve').length;
    const rejectCount = currentVotes.filter(v => v.vote === 'reject').length;

    // Strict majority check (> 50%)
    if (eligibleCount > 0) {
      const threshold = eligibleCount / 2.0;
      if (approveCount > threshold) {
        session.status = 'approved';
        session.rejection_reason = null;
      } else if (rejectCount > threshold) {
        session.status = 'rejected';
        session.rejection_reason = rejectionReason || 'Rejected by majority vote of participants.';
      }
    }
    session.updated_at = new Date().toISOString();

    state.auditLogs.unshift({
      id: 'log-' + Math.random().toString(36).substring(2, 9),
      group_id: session.group_id,
      session_id: sessionId,
      user_id: voterId,
      action: session.status === 'approved' ? 'session_approved' : (session.status === 'rejected' ? 'session_rejected' : 'vote_cast'),
      details: { vote, approveCount, rejectCount, eligibleCount, status: session.status },
      created_at: new Date().toISOString(),
    });

    this.saveState(state);
    return {
      session: this.getSession(sessionId)!,
      eligibleCount,
      approveCount,
      rejectCount,
    };
  }

  // --- Leaderboard & Stats ---
  static getLeaderboard(groupId: string): LeaderboardEntry[] {
    const state = this.getState();
    const members = state.groupMembers.filter(m => m.group_id === groupId);
    const approvedSessions = state.sessions.filter(s => s.group_id === groupId && s.status === 'approved');
    const approvedSessionIds = new Set(approvedSessions.map(s => s.id));

    // Calculate totals for each member
    const memberStats = members.map(member => {
      const profile = state.profiles.find(p => p.id === member.user_id);
      const results = state.sessionResults.filter(
        r => approvedSessionIds.has(r.session_id) && r.user_id === member.user_id
      );

      const totalWins = results.reduce((sum, r) => sum + r.wins, 0);
      const participatedSessions = approvedSessions.filter(s =>
        state.sessionResults.some(r => r.session_id === s.id && r.user_id === member.user_id)
      );
      
      const totalMatches = participatedSessions.reduce((sum, s) => sum + s.total_matches, 0);
      const winRate = totalMatches > 0 ? (totalWins / totalMatches) * 100 : 0;

      // Current winning streak in approved sessions
      let currentStreak = 0;
      // Sort approved sessions reverse chronologically
      const sortedApproved = [...participatedSessions].sort(
        (a, b) => new Date(b.session_date).getTime() - new Date(a.session_date).getTime()
      );

      for (const s of sortedApproved) {
        const sessResults = state.sessionResults.filter(r => r.session_id === s.id);
        const maxWins = Math.max(...sessResults.map(r => r.wins), 0);
        const myWins = sessResults.find(r => r.user_id === member.user_id)?.wins || 0;
        if (myWins === maxWins && myWins > 0) {
          currentStreak++;
        } else {
          break;
        }
      }

      return {
        user_id: member.user_id,
        display_name: profile?.display_name || 'Player',
        avatar_url: profile?.avatar_url || null,
        total_wins: totalWins,
        total_matches: totalMatches,
        total_sessions: participatedSessions.length,
        win_rate: winRate,
        current_streak: currentStreak,
      };
    });

    // Sort by total wins DESC, then display name ASC
    memberStats.sort((a, b) => {
      if (b.total_wins !== a.total_wins) return b.total_wins - a.total_wins;
      return a.display_name.localeCompare(b.display_name);
    });

    // Standard Competition Ranking: 1, 2, 2, 4
    let currentRank = 1;
    const rankedLeaderboard: LeaderboardEntry[] = [];

    for (let i = 0; i < memberStats.length; i++) {
      if (i > 0 && memberStats[i].total_wins < memberStats[i - 1].total_wins) {
        currentRank = i + 1;
      }
      rankedLeaderboard.push({
        ...memberStats[i],
        rank: currentRank,
      });
    }

    return rankedLeaderboard;
  }

  static getPlayerStats(groupId: string, userId: string): PlayerStats {
    const leaderboard = this.getLeaderboard(groupId);
    const entry = leaderboard.find(e => e.user_id === userId);
    const profile = this.getProfile(userId);

    const state = this.getState();
    const approvedSessions = state.sessions.filter(s => s.group_id === groupId && s.status === 'approved');
    const myResults = state.sessionResults.filter(
      r => r.user_id === userId && approvedSessions.some(s => s.id === r.session_id)
    );
    const bestSessionWins = myResults.reduce((max, r) => Math.max(max, r.wins), 0);

    return {
      user_id: userId,
      display_name: profile?.display_name || 'Player',
      avatar_url: profile?.avatar_url || null,
      total_wins: entry?.total_wins || 0,
      total_sessions: entry?.total_sessions || 0,
      total_matches: entry?.total_matches || 0,
      win_rate: entry?.win_rate || 0,
      current_streak: entry?.current_streak || 0,
      best_session_wins: bestSessionWins,
    };
  }

  static getAuditLogs(groupId: string): AuditLog[] {
    const state = this.getState();
    return state.auditLogs
      .filter(l => l.group_id === groupId)
      .map(l => ({
        ...l,
        profile: state.profiles.find(p => p.id === l.user_id),
      }));
  }
}
