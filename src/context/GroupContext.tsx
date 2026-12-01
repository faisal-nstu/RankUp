import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Game, LeaderboardEntry, Session, PlayerStats, AuditLog, Profile } from '../types/database';
import { useAuth } from './AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { MockStorageEngine } from '../lib/mockStorage';

interface GroupContextType {
  games: Game[];
  players: Profile[];
  inviteCode: string;
  sessions: Session[];
  leaderboard: LeaderboardEntry[];
  auditLogs: AuditLog[];
  loading: boolean;
  refreshGroupData: () => Promise<void>;
  createGame: (name: string) => Promise<Game>;
  verifyInviteCode: (code: string) => Promise<boolean>;
  regenerateInviteCode: () => Promise<string>;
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
  const [games, setGames] = useState<Game[]>([]);
  const [players, setPlayers] = useState<Profile[]>([]);
  const [inviteCode, setInviteCode] = useState<string>('LEEDR2026');
  const [sessions, setSessions] = useState<Session[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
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

        for (const s of approved) {
          const res = (s.results || []).find(r => r.user_id === p.id);
          if (res) {
            totalWins += res.wins;
            totalMatches += s.total_matches;
            totalSessions += 1;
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
      setGames([]);
      setPlayers([]);
      setSessions([]);
      setLeaderboard([]);
      setAuditLogs([]);
      setLoading(false);
      return;
    }

    try {
      if (!isSupabaseConfigured) {
        const allGames = MockStorageEngine.getGames();
        const allPlayers = MockStorageEngine.getProfiles();
        const allSessions = MockStorageEngine.getSessions('all');
        const allLogs = MockStorageEngine.getAuditLogs('all');

        setGames(allGames);
        setPlayers(allPlayers);
        setInviteCode(MockStorageEngine.getAppInviteCode());
        setSessions(allSessions);
        setLeaderboard(computeLeaderboardFromState(allPlayers, allSessions, 'all'));
        setAuditLogs(allLogs);
      } else {
        const [{ data: allGames }, { data: allProfiles }, { data: configData }, { data: allSess }, { data: allLogs }] =
          await Promise.all([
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

        const availableGames = (allGames as Game[]) || [];
        const availablePlayers = (allProfiles as Profile[]) || [];
        const availableSessions = ((allSess as any) as Session[]) || [];

        setGames(availableGames);
        setPlayers(availablePlayers);
        if (configData?.invite_code) {
          setInviteCode(configData.invite_code);
        }
        setSessions(availableSessions);
        setLeaderboard(computeLeaderboardFromState(availablePlayers, availableSessions, 'all'));
        setAuditLogs((allLogs as AuditLog[]) || []);
      }
    } catch (err) {
      console.error('Error loading app data:', err);
    } finally {
      setLoading(false);
    }
  }, [user, computeLeaderboardFromState]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
        throw new Error('Database migration 20261201020000_drop_groups_use_games.sql has not been applied in Supabase SQL Editor yet.');
      }
      throw error;
    }
    return Boolean(data);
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

  const recordSession = async (
    sessionDate: string,
    results: { userId: string; wins: number }[],
    gameId?: string
  ): Promise<Session> => {
    const targetGameId = gameId || games[0]?.id;
    if (!user || !targetGameId) throw new Error('Please select a game first');

    if (!isSupabaseConfigured) {
      const created = MockStorageEngine.recordSession(targetGameId, user.id, sessionDate, results);
      await loadData();
      return created;
    }

    const { data: sessionId, error } = await supabase.rpc('record_session_atomic', {
      p_game_id: targetGameId,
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
    for (const s of approved) {
      const r = (s.results || []).find(res => res.user_id === userId);
      if (r && r.wins > bestSessionWins) bestSessionWins = r.wins;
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
        games,
        players,
        inviteCode,
        sessions,
        leaderboard,
        auditLogs,
        loading,
        refreshGroupData,
        createGame,
        verifyInviteCode,
        regenerateInviteCode,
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
