import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Circle, Game, LeaderboardEntry, Session, PlayerStats, AuditLog, Profile } from '../types/database';
import { useAuth } from './AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { MockStorageEngine } from '../lib/mockStorage';

const ACTIVE_CIRCLE_KEY = 'rankup_active_circle_v1';

interface GroupContextType {
  circles: Circle[];
  activeCircle: Circle | null;
  selectCircle: (circleId: string) => void;
  createCircle: (name: string, memberIds?: string[]) => Promise<Circle>;
  addCircleMember: (circleId: string, userId: string) => Promise<void>;
  removeCircleMember: (circleId: string, userId: string) => Promise<void>;
  games: Game[];
  allPlayers: Profile[];
  players: Profile[];
  inviteCode: string;
  sessions: Session[];
  leaderboard: LeaderboardEntry[];
  auditLogs: AuditLog[];
  loading: boolean;
  refreshGroupData: () => Promise<void>;
  createGame: (name: string) => Promise<Game>;
  verifyInviteCode: (code: string) => Promise<boolean>;
  getInviteCircleName: (code: string) => Promise<string | null>;
  regenerateInviteCode: () => Promise<string>;
  regenerateCircleInvite: (circleId: string) => Promise<string>;
  joinCircleByInvite: (code: string) => Promise<string | null>;
  recordSession: (sessionDate: string, results: { userId: string; wins: number }[], gameId?: string) => Promise<Session>;
  reviseSession: (sessionId: string, sessionDate: string, results: { userId: string; wins: number }[]) => Promise<Session>;
  castVote: (sessionId: string, vote: 'approve' | 'reject', rejectionReason?: string) => Promise<void>;
  checkDuplicate: (sessionDate: string, participantIds: string[], gameId?: string) => Session | null;
  getLeaderboard: (gameId: string | 'all') => LeaderboardEntry[];
  getPlayerStats: (userId: string) => PlayerStats;
  pendingSessionsCount: number;
  myPendingVoteCount: number;
}

const GroupContext = createContext<GroupContextType | undefined>(undefined);

export const GroupProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [circles, setCircles] = useState<Circle[]>([]);
  const [activeCircleId, setActiveCircleId] = useState<string | null>(() => {
    return localStorage.getItem(ACTIVE_CIRCLE_KEY);
  });
  const [games, setGames] = useState<Game[]>([]);
  const [allPlayers, setAllPlayers] = useState<Profile[]>([]);
  const [allSessionsRaw, setAllSessionsRaw] = useState<Session[]>([]);
  const [allAuditLogsRaw, setAllAuditLogsRaw] = useState<AuditLog[]>([]);
  const [inviteCode, setInviteCode] = useState<string>('LEEDR2026');
  const [loading, setLoading] = useState(true);

  const computeLeaderboardFromState = useCallback(
    (allPlayers: Profile[], allSessions: Session[], gameId: string | 'all'): LeaderboardEntry[] => {
      const approved = allSessions.filter(
        s => s.status === 'approved' && (gameId === 'all' || s.game_id === gameId)
      );

      const stats = allPlayers.map(p => {
        let totalWins = 0;
        let totalMatches = 0;
        let totalSessions = 0;
        let fifers = 0;

        for (const s of approved) {
          const res = (s.results || []).find(r => r.user_id === p.id);
          if (res) {
            totalWins += res.wins;
            totalMatches += s.total_matches;
            totalSessions += 1;
            if (res.wins >= 5) {
              fifers += 1;
            }
          }
        }

        const winRate = totalMatches > 0 ? (totalWins / totalMatches) * 100 : 0;

        return {
          user_id: p.id,
          display_name: p.display_name,
          avatar_url: p.avatar_url,
          total_wins: totalWins,
          total_matches: totalMatches,
          total_sessions: totalSessions,
          win_rate: winRate,
          current_streak: 0,
          fifers,
        };
      });

      stats.sort((a, b) => {
        if (b.total_wins !== a.total_wins) return b.total_wins - a.total_wins;
        return a.display_name.localeCompare(b.display_name);
      });

      let currentRank = 1;
      return stats.map((entry, i) => {
        if (i > 0 && entry.total_wins < stats[i - 1].total_wins) {
          currentRank = i + 1;
        }
        return { ...entry, rank: currentRank };
      });
    },
    []
  );

  const loadData = useCallback(async () => {
    if (!user) {
      setCircles([]);
      setGames([]);
      setAllPlayers([]);
      setAllSessionsRaw([]);
      setAllAuditLogsRaw([]);
      setLoading(false);
      return;
    }

    try {
      if (!isSupabaseConfigured) {
        const myCircles = MockStorageEngine.getCircles(user.id);
        const allGames = MockStorageEngine.getGames();
        const registeredPlayers = MockStorageEngine.getProfiles();
        const allSess = MockStorageEngine.getSessions('all');
        const allLogs = MockStorageEngine.getAuditLogs('all');

        setCircles(myCircles);
        setGames(allGames);
        setAllPlayers(registeredPlayers);
        setInviteCode(MockStorageEngine.getAppInviteCode());
        setAllSessionsRaw(allSess);
        setAllAuditLogsRaw(allLogs);

        setActiveCircleId(prev => {
          if (prev && myCircles.some(c => c.id === prev)) return prev;
          const next = myCircles[0]?.id || null;
          if (next) localStorage.setItem(ACTIVE_CIRCLE_KEY, next);
          return next;
        });
      } else {
        const [
          { data: myCirclesData },
          { data: circleMembersData },
          { data: allGames },
          { data: allProfiles },
          { data: configData },
          { data: allSess },
          { data: allLogs },
        ] = await Promise.all([
          supabase.from('circles').select('*').order('created_at', { ascending: true }),
          supabase.from('circle_members').select('circle_id, user_id'),
          supabase.from('games').select('*').order('created_at', { ascending: true }),
          supabase.from('profiles').select('*').order('display_name', { ascending: true }),
          supabase.from('app_config').select('invite_code').eq('id', 1).maybeSingle(),
          supabase
            .from('sessions')
            .select(`
                *,
                creator:profiles!sessions_created_by_fkey(*),
                results:session_results(*, profile:profiles(*)),
                votes:session_votes(*, profile:profiles(*))
              `)
            .order('session_date', { ascending: false }),
          supabase
            .from('audit_logs')
            .select('*, profile:profiles(*)')
            .order('created_at', { ascending: false })
            .limit(50),
        ]);

        const membersList = (circleMembersData as Array<{ circle_id: string; user_id: string }>) || [];
        const loadedCircles: Circle[] = ((myCirclesData as Circle[]) || []).map(c => ({
          ...c,
          member_ids: membersList.filter(m => m.circle_id === c.id).map(m => m.user_id),
        }));

        const availableGames = (allGames as Game[]) || [];
        const availablePlayers = (allProfiles as Profile[]) || [];
        const availableSessions = ((allSess as any) as Session[]) || [];

        setCircles(loadedCircles);
        setGames(availableGames);
        setAllPlayers(availablePlayers);
        if (configData?.invite_code) {
          setInviteCode(configData.invite_code);
        }
        setAllSessionsRaw(availableSessions);
        setAllAuditLogsRaw((allLogs as AuditLog[]) || []);

        setActiveCircleId(prev => {
          if (prev && loadedCircles.some(c => c.id === prev)) return prev;
          const next = loadedCircles[0]?.id || null;
          if (next) localStorage.setItem(ACTIVE_CIRCLE_KEY, next);
          return next;
        });
      }
    } catch (err) {
      console.error('Error loading app data:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeCircle = circles.find(c => c.id === activeCircleId) || circles[0] || null;

  const players = activeCircle
    ? allPlayers.filter(p => (activeCircle.member_ids || []).includes(p.id))
    : allPlayers;

  const sessions = activeCircle
    ? allSessionsRaw.filter(s => s.circle_id === activeCircle.id)
    : allSessionsRaw;

  const auditLogs = activeCircle
    ? allAuditLogsRaw.filter(l => l.circle_id === activeCircle.id)
    : allAuditLogsRaw;

  const leaderboard = computeLeaderboardFromState(players, sessions, 'all');

  const selectCircle = (circleId: string) => {
    setActiveCircleId(circleId);
    localStorage.setItem(ACTIVE_CIRCLE_KEY, circleId);
  };

  const createCircle = async (name: string, memberIds: string[] = []): Promise<Circle> => {
    if (!user) throw new Error('Must be signed in to create a circle');

    if (!isSupabaseConfigured) {
      const created = MockStorageEngine.createCircle(name, user.id, memberIds);
      localStorage.setItem(ACTIVE_CIRCLE_KEY, created.id);
      setActiveCircleId(created.id);
      await loadData();
      return created;
    }

    const { data: newId, error } = await supabase.rpc('create_circle', {
      p_name: name.trim(),
      p_member_ids: memberIds,
    });
    if (error) throw error;

    const circleId = newId as string;
    localStorage.setItem(ACTIVE_CIRCLE_KEY, circleId);
    setActiveCircleId(circleId);
    await loadData();

    return {
      id: circleId,
      name: name.trim(),
      created_by: user.id,
      created_at: new Date().toISOString(),
      member_ids: Array.from(new Set([user.id, ...memberIds])),
    };
  };

  const addCircleMember = async (circleId: string, userId: string): Promise<void> => {
    if (!user) throw new Error('Must be signed in');
    if (!isSupabaseConfigured) {
      MockStorageEngine.addCircleMember(circleId, userId);
      await loadData();
      return;
    }
    const { error } = await supabase
      .from('circle_members')
      .insert({ circle_id: circleId, user_id: userId, role: 'member' });
    if (error) throw error;
    await loadData();
  };

  const removeCircleMember = async (circleId: string, userId: string): Promise<void> => {
    if (!user) throw new Error('Must be signed in');
    if (!isSupabaseConfigured) {
      MockStorageEngine.removeCircleMember(circleId, userId);
      await loadData();
      return;
    }
    const { error } = await supabase
      .from('circle_members')
      .delete()
      .eq('circle_id', circleId)
      .eq('user_id', userId);
    if (error) throw error;
    await loadData();
  };

  const refreshGroupData = async () => {
    await loadData();
  };

  const createGame = async (name: string): Promise<Game> => {
    if (!user) throw new Error('Must be signed in to add a game');

    if (!isSupabaseConfigured) {
      const created = MockStorageEngine.createGame(name, user.id);
      await loadData();
      return created;
    }

    const { data: game, error } = await supabase
      .from('games')
      .insert({ name: name.trim(), created_by: user.id })
      .select()
      .single();

    if (error) throw error;
    await loadData();
    return game as Game;
  };

  const verifyInviteCode = async (code: string): Promise<boolean> => {
    if (!code.trim()) return false;
    if (!isSupabaseConfigured) {
      return MockStorageEngine.verifyInviteCode(code);
    }
    const { data, error } = await supabase.rpc('verify_app_invite', {
      p_invite_code: code.trim(),
    });
    if (error) {
      if (error.code === 'PGRST202') {
        throw new Error('Database schema needs to be updated in Supabase SQL Editor.');
      }
      throw error;
    }
    return Boolean(data);
  };

  const getInviteCircleName = async (code: string): Promise<string | null> => {
    if (!code.trim()) return null;
    if (!isSupabaseConfigured) {
      return MockStorageEngine.getInviteCircleName(code);
    }
    const { data, error } = await supabase.rpc('get_invite_circle_name', {
      p_invite_code: code.trim(),
    });
    if (error) return null;
    return (data as string) || null;
  };

  const regenerateInviteCode = async (): Promise<string> => {
    if (!user) throw new Error('Must be signed in');
    if (!isSupabaseConfigured) {
      const code = MockStorageEngine.regenerateInviteCode();
      setInviteCode(code);
      return code;
    }
    const { data, error } = await supabase.rpc('regenerate_app_invite');
    if (error) throw error;
    setInviteCode(data as string);
    return data as string;
  };

  const regenerateCircleInvite = async (circleId: string): Promise<string> => {
    if (!user) throw new Error('Must be signed in');
    if (!isSupabaseConfigured) {
      const code = MockStorageEngine.regenerateCircleInvite(circleId);
      await loadData();
      return code;
    }
    const { data, error } = await supabase.rpc('regenerate_circle_invite', {
      p_circle_id: circleId,
    });
    if (error) throw error;
    await loadData();
    return data as string;
  };

  const joinCircleByInvite = async (code: string): Promise<string | null> => {
    if (!user) throw new Error('Must be signed in');
    if (!isSupabaseConfigured) {
      const circleId = MockStorageEngine.joinCircleByInvite(code, user.id);
      if (circleId) {
        localStorage.setItem(ACTIVE_CIRCLE_KEY, circleId);
        setActiveCircleId(circleId);
        await loadData();
      }
      return circleId;
    }
    const { data, error } = await supabase.rpc('join_circle_by_invite', {
      p_invite_code: code.trim(),
    });
    if (error) throw error;
    const circleId = (data as string) || null;
    if (circleId) {
      localStorage.setItem(ACTIVE_CIRCLE_KEY, circleId);
      setActiveCircleId(circleId);
      await loadData();
    }
    return circleId;
  };

  const recordSession = async (
    sessionDate: string,
    results: { userId: string; wins: number }[],
    gameId?: string
  ): Promise<Session> => {
    const targetGameId = gameId || games[0]?.id;
    if (!user || !targetGameId) throw new Error('Please select a game first');

    if (!isSupabaseConfigured) {
      const created = MockStorageEngine.recordSession(
        targetGameId,
        user.id,
        sessionDate,
        results,
        activeCircle?.id || null
      );
      await loadData();
      return created;
    }

    const { data: sessionId, error } = await supabase.rpc('record_session_atomic', {
      p_game_id: targetGameId,
      p_session_date: sessionDate,
      p_results: results.map(r => ({ user_id: r.userId, wins: r.wins })),
      p_circle_id: activeCircle?.id || null,
    });

    if (error) throw error;
    await loadData();

    const { data: sess } = await supabase
      .from('sessions')
      .select('*, results:session_results(*), votes:session_votes(*)')
      .eq('id', sessionId)
      .single();

    return sess;
  };

  const reviseSession = async (
    sessionId: string,
    sessionDate: string,
    results: { userId: string; wins: number }[]
  ): Promise<Session> => {
    if (!user) throw new Error('Must be signed in');

    if (!isSupabaseConfigured) {
      const revised = MockStorageEngine.reviseSession(sessionId, user.id, sessionDate, results);
      await loadData();
      return revised;
    }

    const { error } = await supabase.rpc('revise_session_atomic', {
      p_session_id: sessionId,
      p_session_date: sessionDate,
      p_results: results.map(r => ({ user_id: r.userId, wins: r.wins })),
    });

    if (error) throw error;
    await loadData();

    const { data: sess } = await supabase
      .from('sessions')
      .select('*, results:session_results(*), votes:session_votes(*)')
      .eq('id', sessionId)
      .single();

    return sess;
  };

  const castVote = async (sessionId: string, vote: 'approve' | 'reject', rejectionReason?: string) => {
    if (!user) throw new Error('Must be signed in');

    if (!isSupabaseConfigured) {
      MockStorageEngine.castVote(sessionId, user.id, vote, rejectionReason);
      await loadData();
      return;
    }

    const { error } = await supabase.rpc('cast_session_vote', {
      p_session_id: sessionId,
      p_vote: vote,
      p_rejection_reason: rejectionReason || null,
    });

    if (error) throw error;
    await loadData();
  };

  const checkDuplicate = (sessionDate: string, participantIds: string[], gameId?: string): Session | null => {
    const targetGameId = gameId || games[0]?.id;
    if (!targetGameId) return null;
    const matchingDate = sessions.find(s => s.game_id === targetGameId && s.session_date === sessionDate);
    if (!matchingDate) return null;

    const participants = (matchingDate.results || []).map(r => r.user_id);
    const overlaps = participantIds.filter(id => participants.includes(id));
    return overlaps.length > 0 ? matchingDate : null;
  };

  const getLeaderboard = useCallback(
    (gameId: string | 'all'): LeaderboardEntry[] => {
      return computeLeaderboardFromState(players, sessions, gameId);
    },
    [computeLeaderboardFromState, players, sessions]
  );

  const getPlayerStats = (userId: string): PlayerStats => {
    const entry = leaderboard.find(l => l.user_id === userId);
    const prof = players.find(p => p.id === userId);
    const approved = sessions.filter(s => s.status === 'approved');
    let bestSessionWins = 0;
    let fifers = 0;
    for (const s of approved) {
      const r = (s.results || []).find(res => res.user_id === userId);
      if (r) {
        if (r.wins > bestSessionWins) bestSessionWins = r.wins;
        if (r.wins >= 5) fifers += 1;
      }
    }

    return {
      user_id: userId,
      display_name: prof?.display_name || entry?.display_name || 'Player',
      avatar_url: prof?.avatar_url || entry?.avatar_url || null,
      total_wins: entry?.total_wins || 0,
      total_sessions: entry?.total_sessions || 0,
      total_matches: entry?.total_matches || 0,
      win_rate: entry?.win_rate || 0,
      current_streak: entry?.current_streak || 0,
      best_session_wins: bestSessionWins,
      fifers,
    };
  };

  const pendingSessions = sessions.filter(s => s.status === 'pending');
  const pendingSessionsCount = pendingSessions.length;

  const myPendingVoteCount = pendingSessions.filter(s => {
    if (!user) return false;
    if (s.created_by === user.id) return false;
    const isParticipant = (s.results || []).some(r => r.user_id === user.id);
    if (!isParticipant) return false;
    const hasVoted = (s.votes || []).some(v => v.user_id === user.id);
    return !hasVoted;
  }).length;

  return (
    <GroupContext.Provider
      value={{
        circles,
        activeCircle,
        selectCircle,
        createCircle,
        addCircleMember,
        removeCircleMember,
        games,
        allPlayers,
        players,
        inviteCode,
        sessions,
        leaderboard,
        auditLogs,
        loading,
        refreshGroupData,
        createGame,
        verifyInviteCode,
        getInviteCircleName,
        regenerateInviteCode,
        regenerateCircleInvite,
        joinCircleByInvite,
        recordSession,
        reviseSession,
        castVote,
        checkDuplicate,
        getLeaderboard,
        getPlayerStats,
        pendingSessionsCount,
        myPendingVoteCount,
      }}
    >
      {children}
    </GroupContext.Provider>
  );
};

export const useGroup = () => {
  const context = useContext(GroupContext);
  if (!context) {
    throw new Error('useGroup must be used within a GroupProvider');
  }
  return context;
};
