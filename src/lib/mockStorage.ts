import { Profile, Circle, CircleMember, Game, Session, SessionResult, SessionVote, AuditLog, LeaderboardEntry } from '../types/database';

export interface MockState {
  profiles: Profile[];
  circles: Circle[];
  circleMembers: CircleMember[];
  games: Game[];
  appInviteCode: string;
  sessions: Session[];
  sessionResults: SessionResult[];
  sessionVotes: SessionVote[];
  auditLogs: AuditLog[];
}

const STORAGE_KEY = 'uno_league_local_state_v2';

const INITIAL_PROFILES: Profile[] = [
  {
    id: 'u-alex',
    email: 'alex@unoleague.local',
    display_name: 'Alex',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Alex',
    is_super_admin: true,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'u-rahim',
    email: 'rahim@unoleague.local',
    display_name: 'Rahim',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Rahim',
    created_at: new Date(Date.now() - 28 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'u-sakib',
    email: 'sakib@unoleague.local',
    display_name: 'Sakib',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Sakib',
    created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'u-tanvir',
    email: 'tanvir@unoleague.local',
    display_name: 'Tanvir',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Tanvir',
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
];

const INITIAL_CIRCLES: Circle[] = [
  {
    id: 'c-friends',
    name: 'FRIENDS',
    invite_code: 'FRIENDS8',
    created_by: 'u-alex',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: 'c-family',
    name: 'FAMILY',
    invite_code: 'FAMILY26',
    created_by: 'u-alex',
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
  },
];

const INITIAL_CIRCLE_MEMBERS: CircleMember[] = [
  { id: 'cm-1', circle_id: 'c-friends', user_id: 'u-alex', role: 'admin', joined_at: new Date(Date.now() - 30 * 86400000).toISOString() },
  { id: 'cm-2', circle_id: 'c-friends', user_id: 'u-rahim', role: 'member', joined_at: new Date(Date.now() - 28 * 86400000).toISOString() },
  { id: 'cm-3', circle_id: 'c-friends', user_id: 'u-sakib', role: 'member', joined_at: new Date(Date.now() - 25 * 86400000).toISOString() },
  { id: 'cm-4', circle_id: 'c-friends', user_id: 'u-tanvir', role: 'member', joined_at: new Date(Date.now() - 20 * 86400000).toISOString() },
  { id: 'cm-5', circle_id: 'c-family', user_id: 'u-alex', role: 'admin', joined_at: new Date(Date.now() - 20 * 86400000).toISOString() },
  { id: 'cm-6', circle_id: 'c-family', user_id: 'u-rahim', role: 'member', joined_at: new Date(Date.now() - 20 * 86400000).toISOString() },
];

const INITIAL_GAMES: Game[] = [
  {
    id: 'game-uno',
    name: 'UNO',
    created_by: 'u-alex',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: 'game-dart',
    name: 'DART',
    created_by: 'u-alex',
    created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
  },
  {
    id: 'game-29',
    name: '29',
    created_by: 'u-alex',
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
  },
];

const S1_ID = 's-nov24';
const S2_ID = 's-nov30-pending';
const S3_ID = 's-family-dart';

const INITIAL_SESSIONS: Session[] = [
  {
    id: S1_ID,
    circle_id: 'c-friends',
    game_id: 'game-uno',
    session_date: '2026-11-24',
    created_by: 'u-alex',
    total_matches: 11,
    status: 'approved',
    rejection_reason: null,
    submitted_at: new Date(Date.now() - 6 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 6 * 86400000).toISOString(),
  },
  {
    id: S2_ID,
    circle_id: 'c-friends',
    game_id: 'game-uno',
    session_date: '2026-11-30',
    created_by: 'u-alex',
    total_matches: 11,
    status: 'pending',
    rejection_reason: null,
    submitted_at: new Date(Date.now() - 3 * 3600000).toISOString(),
    updated_at: new Date(Date.now() - 3 * 3600000).toISOString(),
  },
  {
    id: S3_ID,
    circle_id: 'c-family',
    game_id: 'game-dart',
    session_date: '2026-12-01',
    created_by: 'u-alex',
    total_matches: 6,
    status: 'approved',
    rejection_reason: null,
    submitted_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
];

const INITIAL_RESULTS: SessionResult[] = [
  { id: 'r1', session_id: S1_ID, user_id: 'u-alex', wins: 5 },
  { id: 'r2', session_id: S1_ID, user_id: 'u-rahim', wins: 3 },
  { id: 'r3', session_id: S1_ID, user_id: 'u-sakib', wins: 2 },
  { id: 'r4', session_id: S1_ID, user_id: 'u-tanvir', wins: 1 },

  { id: 'r5', session_id: S2_ID, user_id: 'u-alex', wins: 5 },
  { id: 'r6', session_id: S2_ID, user_id: 'u-rahim', wins: 3 },
  { id: 'r7', session_id: S2_ID, user_id: 'u-sakib', wins: 2 },
  { id: 'r8', session_id: S2_ID, user_id: 'u-tanvir', wins: 1 },

  { id: 'r9', session_id: S3_ID, user_id: 'u-rahim', wins: 4 },
  { id: 'r10', session_id: S3_ID, user_id: 'u-alex', wins: 2 },
];

const INITIAL_VOTES: SessionVote[] = [
  { id: 'v1', session_id: S2_ID, user_id: 'u-rahim', vote: 'approve', voted_at: new Date(Date.now() - 1 * 3600000).toISOString() },
];

const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log-1',
    game_id: 'game-uno',
    session_id: S1_ID,
    user_id: 'u-alex',
    action: 'session_approved',
    details: { note: 'Historical session approved' },
    created_at: new Date(Date.now() - 6 * 86400000).toISOString(),
  },
  {
    id: 'log-2',
    game_id: 'game-uno',
    session_id: S2_ID,
    user_id: 'u-alex',
    action: 'session_created',
    details: { total_matches: 11, session_date: '2026-11-30' },
    created_at: new Date(Date.now() - 3 * 3600000).toISOString(),
  },
  {
    id: 'log-3',
    game_id: 'game-uno',
    session_id: S2_ID,
    user_id: 'u-rahim',
    action: 'vote_cast',
    details: { vote: 'approve', eligible_voters: 3, approvals: 1, rejections: 0 },
    created_at: new Date(Date.now() - 1 * 3600000).toISOString(),
  },
];

export class MockStorageEngine {
  private static getState(): MockState {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial: MockState = {
        profiles: INITIAL_PROFILES,
        circles: INITIAL_CIRCLES,
        circleMembers: INITIAL_CIRCLE_MEMBERS,
        games: INITIAL_GAMES,
        appInviteCode: 'LEEDR2026',
        sessions: INITIAL_SESSIONS,
        sessionResults: INITIAL_RESULTS,
        sessionVotes: INITIAL_VOTES,
        auditLogs: INITIAL_AUDIT_LOGS,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    try {
      const parsed = JSON.parse(raw) as MockState;
      if (!parsed.circles || !parsed.circleMembers) {
        parsed.circles = INITIAL_CIRCLES;
        parsed.circleMembers = INITIAL_CIRCLE_MEMBERS;
        parsed.sessions = (parsed.sessions || []).map(s => ({ ...s, circle_id: s.circle_id || 'c-friends' }));
        parsed.auditLogs = (parsed.auditLogs || []).map(l => ({ ...l, circle_id: l.circle_id || 'c-friends' }));
        this.saveState(parsed);
      } else if (parsed.circles.some(c => !c.invite_code)) {
        parsed.circles = parsed.circles.map(c => ({
          ...c,
          invite_code: c.invite_code || Math.random().toString(36).substring(2, 10).toUpperCase(),
        }));
        this.saveState(parsed);
      }
      return parsed;
    } catch {
      return {
        profiles: INITIAL_PROFILES,
        circles: INITIAL_CIRCLES,
        circleMembers: INITIAL_CIRCLE_MEMBERS,
        games: INITIAL_GAMES,
        appInviteCode: 'LEEDR2026',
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

  // --- Profiles ---
  static getProfiles(): Profile[] {
    return this.getState().profiles;
  }

  static getProfile(id: string): Profile | undefined {
    return this.getState().profiles.find(p => p.id === id);
  }

  static findProfileByUsername(username: string): Profile | undefined {
    const cleaned = username.trim().toLowerCase();
    return this.getState().profiles.find(
      p => p.email?.split('@')[0].toLowerCase() === cleaned || p.display_name.toLowerCase() === cleaned
    );
  }

  static createProfile(username: string, displayName: string): Profile {
    const state = this.getState();
    const cleaned = username.trim().toLowerCase();
    const existing = state.profiles.find(p => p.email?.split('@')[0].toLowerCase() === cleaned);
    if (existing) {
      throw new Error('This username is already taken');
    }
    const id = 'u-' + Math.random().toString(36).substring(2, 9);
    const newProfile: Profile = {
      id,
      email: `${cleaned}@unoleague.local`,
      display_name: displayName.trim(),
      avatar_url: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(displayName.trim())}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    state.profiles.push(newProfile);
    this.saveState(state);
    return newProfile;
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

  // --- Circles ---
  static getCircles(userId: string): Circle[] {
    const state = this.getState();
    const myCircleIds = new Set(
      state.circleMembers.filter(m => m.user_id === userId).map(m => m.circle_id)
    );
    return state.circles
      .filter(c => myCircleIds.has(c.id))
      .map(c => ({
        ...c,
        member_ids: state.circleMembers.filter(m => m.circle_id === c.id).map(m => m.user_id),
      }));
  }

  static createCircle(name: string, creatorId: string, memberIds: string[] = []): Circle {
    const cleaned = name.trim();
    if (!cleaned) throw new Error('Circle name is required');
    const state = this.getState();
    const id = 'c-' + Math.random().toString(36).substring(2, 9);
    const now = new Date().toISOString();
    const circle: Circle = {
      id,
      name: cleaned.toUpperCase(),
      invite_code: Math.random().toString(36).substring(2, 10).toUpperCase(),
      created_by: creatorId,
      created_at: now,
    };
    state.circles.push(circle);
    const uniqueMembers = Array.from(new Set([creatorId, ...memberIds]));
    for (const uid of uniqueMembers) {
      state.circleMembers.push({
        id: 'cm-' + Math.random().toString(36).substring(2, 9),
        circle_id: id,
        user_id: uid,
        role: uid === creatorId ? 'admin' : 'member',
        joined_at: now,
      });
    }
    this.saveState(state);
    return { ...circle, member_ids: uniqueMembers };
  }

  static addCircleMember(circleId: string, userId: string): void {
    const state = this.getState();
    const exists = state.circleMembers.some(m => m.circle_id === circleId && m.user_id === userId);
    if (!exists) {
      state.circleMembers.push({
        id: 'cm-' + Math.random().toString(36).substring(2, 9),
        circle_id: circleId,
        user_id: userId,
        role: 'member',
        joined_at: new Date().toISOString(),
      });
      this.saveState(state);
    }
  }

  static removeCircleMember(circleId: string, userId: string): void {
    const state = this.getState();
    state.circleMembers = state.circleMembers.filter(
      m => !(m.circle_id === circleId && m.user_id === userId)
    );
    this.saveState(state);
  }

  static regenerateCircleInvite(circleId: string): string {
    const state = this.getState();
    const circle = state.circles.find(c => c.id === circleId);
    if (!circle) throw new Error('Circle not found');
    const newCode = Math.random().toString(36).substring(2, 10).toUpperCase();
    circle.invite_code = newCode;
    this.saveState(state);
    return newCode;
  }

  static getInviteCircleName(code: string): string | null {
    const cleaned = code.trim().toUpperCase();
    const circle = this.getState().circles.find(c => c.invite_code?.toUpperCase() === cleaned);
    return circle ? circle.name : null;
  }

  static joinCircleByInvite(code: string, userId: string): string | null {
    const cleaned = code.trim().toUpperCase();
    const state = this.getState();
    const circle = state.circles.find(c => c.invite_code?.toUpperCase() === cleaned);
    if (!circle) return null;
    const exists = state.circleMembers.some(m => m.circle_id === circle.id && m.user_id === userId);
    if (!exists) {
      state.circleMembers.push({
        id: 'cm-' + Math.random().toString(36).substring(2, 9),
        circle_id: circle.id,
        user_id: userId,
        role: 'member',
        joined_at: new Date().toISOString(),
      });
      this.saveState(state);
    }
    return circle.id;
  }

  static getPublicCircleData(circleId: string): {
    id: string;
    name: string;
    memberCount: number;
    games: Game[];
    players: Profile[];
    sessions: Session[];
  } | null {
    const state = this.getState();
    const circle = state.circles.find(c => c.id === circleId);
    if (!circle) return null;

    const memberIds = new Set(
      state.circleMembers.filter(m => m.circle_id === circleId).map(m => m.user_id)
    );
    const players = state.profiles.filter(p => memberIds.has(p.id));
    const sessions = this.getSessions('all', circleId).filter(s => s.status === 'approved');

    return {
      id: circle.id,
      name: circle.name,
      memberCount: players.length,
      games: state.games,
      players,
      sessions,
    };
  }

  // --- Games & App Invite ---
  static getGames(): Game[] {
    return this.getState().games;
  }

  static getAppInviteCode(): string {
    return this.getState().appInviteCode;
  }

  static regenerateInviteCode(): string {
    const state = this.getState();
    const newCode = 'UNO' + Math.random().toString(36).substring(2, 7).toUpperCase();
    state.appInviteCode = newCode;
    this.saveState(state);
    return newCode;
  }

  static verifyInviteCode(code: string): boolean {
    const cleaned = code.trim().toUpperCase();
    const state = this.getState();
    return (
      state.appInviteCode.toUpperCase() === cleaned ||
      state.circles.some(c => c.invite_code?.toUpperCase() === cleaned)
    );
  }

  static createGame(name: string, userId: string): Game {
    const state = this.getState();
    const newGame: Game = {
      id: 'game-' + Math.random().toString(36).substring(2, 9),
      name: name.trim(),
      created_by: userId,
      created_at: new Date().toISOString(),
    };
    state.games.push(newGame);
    this.saveState(state);
    return newGame;
  }

  // --- Sessions ---
  static getSessions(gameId?: string, circleId?: string | null): Session[] {
    const state = this.getState();
    const sessions = state.sessions
      .filter(s => (!gameId || gameId === 'all' || s.game_id === gameId) && (!circleId || s.circle_id === circleId))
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
        game: state.games.find(g => g.id === s.game_id),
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
      game: state.games.find(g => g.id === s.game_id),
      creator: state.profiles.find(p => p.id === s.created_by),
      results,
      votes,
    };
  }

  static recordSession(
    gameId: string,
    creatorId: string,
    sessionDate: string,
    results: { userId: string; wins: number }[],
    circleId?: string | null
  ): Session {
    if (results.length < 2) throw new Error('At least 2 participants required');

    const totalMatches = results.reduce((sum, r) => sum + r.wins, 0);
    const state = this.getState();

    const sessionId = 's-' + Math.random().toString(36).substring(2, 9);
    const newSession: Session = {
      id: sessionId,
      circle_id: circleId || null,
      game_id: gameId,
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
      game_id: gameId,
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

    session.session_date = sessionDate;
    session.total_matches = totalMatches;
    session.status = 'pending';
    session.rejection_reason = null;
    session.updated_at = new Date().toISOString();

    state.sessionVotes = state.sessionVotes.filter(v => v.session_id !== sessionId);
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
      game_id: session.game_id,
      session_id: sessionId,
      user_id: creatorId,
      action: 'session_revised',
      details: { session_date: sessionDate, total_matches: totalMatches, votes_invalidated: true },
      created_at: new Date().toISOString(),
    });

    this.saveState(state);
    return this.getSession(sessionId)!;
  }

  static castVote(sessionId: string, voterId: string, vote: 'approve' | 'reject', rejectionReason?: string) {
    const state = this.getState();
    const session = state.sessions.find(s => s.id === sessionId);
    if (!session) throw new Error('Session not found');
    if (session.status !== 'pending') throw new Error('Can only vote on pending sessions');

    if (session.created_by === voterId) {
      throw new Error('The creator of a session cannot vote on their own submission');
    }

    const sessionParticipants = state.sessionResults.filter(r => r.session_id === sessionId);
    const isParticipant = sessionParticipants.some(r => r.user_id === voterId);
    if (!isParticipant) {
      throw new Error('Only participants of this session are eligible to vote');
    }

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

    const eligibleVoters = sessionParticipants.filter(p => p.user_id !== session.created_by);
    const eligibleCount = eligibleVoters.length;

    const currentVotes = state.sessionVotes.filter(
      v => v.session_id === sessionId && eligibleVoters.some(ev => ev.user_id === v.user_id)
    );
    const approveCount = currentVotes.filter(v => v.vote === 'approve').length;
    const rejectCount = currentVotes.filter(v => v.vote === 'reject').length;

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
      game_id: session.game_id,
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

  static getLeaderboard(gameId: string = 'all'): LeaderboardEntry[] {
    const state = this.getState();
    const players = state.profiles;
    const approvedSessions = state.sessions.filter(
      s => s.status === 'approved' && (gameId === 'all' || s.game_id === gameId)
    );
    const approvedSessionIds = new Set(approvedSessions.map(s => s.id));

    const memberStats = players.map(profile => {
      const results = state.sessionResults.filter(
        r => approvedSessionIds.has(r.session_id) && r.user_id === profile.id
      );

      const totalWins = results.reduce((sum, r) => sum + r.wins, 0);
      const participatedSessions = approvedSessions.filter(s =>
        state.sessionResults.some(r => r.session_id === s.id && r.user_id === profile.id)
      );

      const totalMatches = participatedSessions.reduce((sum, s) => sum + s.total_matches, 0);
      const winRate = totalMatches > 0 ? (totalWins / totalMatches) * 100 : 0;

      return {
        user_id: profile.id,
        display_name: profile.display_name || 'Player',
        avatar_url: profile.avatar_url || null,
        total_wins: totalWins,
        total_matches: totalMatches,
        total_sessions: participatedSessions.length,
        win_rate: winRate,
        current_streak: 0,
      };
    });

    memberStats.sort((a, b) => {
      if (b.total_wins !== a.total_wins) return b.total_wins - a.total_wins;
      return a.display_name.localeCompare(b.display_name);
    });

    let currentRank = 1;
    const ranked: LeaderboardEntry[] = [];
    for (let i = 0; i < memberStats.length; i++) {
      if (i > 0 && memberStats[i].total_wins < memberStats[i - 1].total_wins) {
        currentRank = i + 1;
      }
      ranked.push({ ...memberStats[i], rank: currentRank });
    }
    return ranked;
  }

  static getAuditLogs(gameId?: string, circleId?: string | null): AuditLog[] {
    const state = this.getState();
    return state.auditLogs
      .filter(l => (!gameId || gameId === 'all' || l.game_id === gameId) && (!circleId || l.circle_id === circleId))
      .map(l => ({
        ...l,
        profile: state.profiles.find(p => p.id === l.user_id),
      }));
  }

  // --- Mock Password Reset Codes ---
  private static readonly RESET_TOKENS_KEY = 'uno_league_mock_reset_tokens_v1';

  static createPasswordResetCode(targetUserId: string, callerUserId?: string): string {
    if (callerUserId) {
      const caller = this.getProfile(callerUserId);
      if (!caller?.is_super_admin) {
        throw new Error('Only the superadmin can generate password reset codes.');
      }
    }
    const profile = this.getProfile(targetUserId);
    if (!profile) {
      throw new Error('Player not found');
    }

    const raw = localStorage.getItem(this.RESET_TOKENS_KEY);
    const tokens: Array<{ userId: string; code: string; expiresAt: number }> = raw ? JSON.parse(raw) : [];
    const filtered = tokens.filter(t => t.userId !== targetUserId);

    const code = Math.random().toString(16).substring(2, 10).toUpperCase().padEnd(8, '0');
    filtered.push({
      userId: targetUserId,
      code,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    });
    localStorage.setItem(this.RESET_TOKENS_KEY, JSON.stringify(filtered));
    return code;
  }

  static resetPasswordWithCode(username: string, code: string, newPassword: string): void {
    const cleanedCode = code.trim().toUpperCase();
    if (!cleanedCode) {
      throw new Error('Reset code is required.');
    }
    if (!newPassword || newPassword.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    const profile = this.findProfileByUsername(username);
    if (!profile) {
      throw new Error('Invalid or expired reset code.');
    }

    const raw = localStorage.getItem(this.RESET_TOKENS_KEY);
    const tokens: Array<{ userId: string; code: string; expiresAt: number }> = raw ? JSON.parse(raw) : [];
    const idx = tokens.findIndex(
      t => t.userId === profile.id && t.code === cleanedCode && t.expiresAt > Date.now()
    );
    if (idx === -1) {
      throw new Error('Invalid or expired reset code.');
    }

    tokens.splice(idx, 1);
    localStorage.setItem(this.RESET_TOKENS_KEY, JSON.stringify(tokens));
  }
}
