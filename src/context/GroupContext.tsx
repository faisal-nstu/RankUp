import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Group, GroupMember, LeaderboardEntry, Session, PlayerStats, AuditLog } from '../types/database';
import { useAuth } from './AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { MockStorageEngine } from '../lib/mockStorage';

interface GroupContextType {
  activeGroup: Group | null;
  members: GroupMember[];
  sessions: Session[];
  leaderboard: LeaderboardEntry[];
  auditLogs: AuditLog[];
  loading: boolean;
  refreshGroupData: () => Promise<void>;
  createGroup: (name: string, description: string) => Promise<Group>;
  joinGroup: (inviteCode: string) => Promise<Group>;
  leaveGroup: () => Promise<void>;
  recordSession: (sessionDate: string, results: { userId: string; wins: number }[]) => Promise<Session>;
  reviseSession: (sessionId: string, sessionDate: string, results: { userId: string; wins: number }[]) => Promise<Session>;
  castVote: (sessionId: string, vote: 'approve' | 'reject', rejectionReason?: string) => Promise<void>;
  checkDuplicate: (sessionDate: string, participantIds: string[]) => Session | null;
  getPlayerStats: (userId: string) => PlayerStats;
  pendingSessionsCount: number;
  myPendingVoteCount: number;
}

const GroupContext = createContext<GroupContextType | undefined>(undefined);
const ACTIVE_GROUP_KEY = 'uno_league_active_group_id';

export const GroupProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [activeGroup, setActiveGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!user) {
      setActiveGroup(null);
      setMembers([]);
      setSessions([]);
      setLeaderboard([]);
      setAuditLogs([]);
      setLoading(false);
      return;
    }

    try {
      if (!isSupabaseConfigured) {
        const groups = MockStorageEngine.getGroups();
        const savedGroupId = localStorage.getItem(ACTIVE_GROUP_KEY);
        const group = groups.find(g => g.id === savedGroupId) || groups[0] || null;
        
        setActiveGroup(group);

        if (group) {
          localStorage.setItem(ACTIVE_GROUP_KEY, group.id);
          const gMembers = MockStorageEngine.getGroupMembers(group.id);
          const gSessions = MockStorageEngine.getSessions(group.id);
          const gLeaderboard = MockStorageEngine.getLeaderboard(group.id);
          const gLogs = MockStorageEngine.getAuditLogs(group.id);

          setMembers(gMembers);
          setSessions(gSessions);
          setLeaderboard(gLeaderboard);
          setAuditLogs(gLogs);
        }
      } else {
        // Supabase Live Data
        // 1. Fetch user's groups
        const { data: memberGroups } = await supabase
          .from('group_members')
          .select('group_id, groups(*)')
          .eq('user_id', user.id);

        let currentGroupId = localStorage.getItem(ACTIVE_GROUP_KEY);
        const availableGroups = (memberGroups || []).map(mg => (mg as any).groups as Group).filter(Boolean);

        let currentGroup = availableGroups.find(g => g.id === currentGroupId) || availableGroups[0] || null;
        setActiveGroup(currentGroup);

        if (currentGroup) {
          localStorage.setItem(ACTIVE_GROUP_KEY, currentGroup.id);

          // Fetch members with profiles
          const { data: mems } = await supabase
            .from('group_members')
            .select('*, profile:profiles(*)')
            .eq('group_id', currentGroup.id);
          setMembers(mems || []);

          // Fetch sessions with results & votes
          const { data: sess } = await supabase
            .from('sessions')
            .select(`
              *,
              creator:profiles!sessions_created_by_fkey(*),
              results:session_results(*, profile:profiles(*)),
              votes:session_votes(*, profile:profiles(*))
            `)
            .eq('group_id', currentGroup.id)
            .order('session_date', { ascending: false });
          setSessions((sess as any) || []);

          // Fetch Leaderboard via RPC
          const { data: lb } = await supabase.rpc('get_group_leaderboard', { p_group_id: currentGroup.id });
          setLeaderboard(lb || []);

          // Fetch Audit Logs
          const { data: logs } = await supabase
            .from('audit_logs')
            .select('*, profile:profiles(*)')
            .eq('group_id', currentGroup.id)
            .order('created_at', { ascending: false })
            .limit(50);
          setAuditLogs(logs || []);
        }
      }
    } catch (err) {
      console.error('Error loading group data:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const refreshGroupData = async () => {
    await loadData();
  };

  const createGroup = async (name: string, description: string): Promise<Group> => {
    if (!user) throw new Error('Must be signed in to create a group');

    if (!isSupabaseConfigured) {
      const newGroup = MockStorageEngine.createGroup(name, description, user.id);
      setActiveGroup(newGroup);
      localStorage.setItem(ACTIVE_GROUP_KEY, newGroup.id);
      await loadData();
      return newGroup;
    }

    const { data: group, error } = await supabase
      .from('groups')
      .insert({ name, description, created_by: user.id })
      .select()
      .single();

    if (error) throw error;

    await supabase.from('group_members').insert({
      group_id: group.id,
      user_id: user.id,
      role: 'admin',
    });

    setActiveGroup(group);
    localStorage.setItem(ACTIVE_GROUP_KEY, group.id);
    await loadData();
    return group;
  };

  const joinGroup = async (inviteCode: string): Promise<Group> => {
    if (!user) throw new Error('Must be signed in to join a group');

    if (!isSupabaseConfigured) {
      const group = MockStorageEngine.joinGroupByInvite(inviteCode, user.id);
      setActiveGroup(group);
      localStorage.setItem(ACTIVE_GROUP_KEY, group.id);
      await loadData();
      return group;
    }

    const { data: groupId, error } = await supabase.rpc('join_group_by_invite', {
      p_invite_code: inviteCode.trim(),
    });

    if (error) throw error;

    const { data: group } = await supabase.from('groups').select('*').eq('id', groupId).single();
    if (!group) throw new Error('Joined group could not be retrieved');

    setActiveGroup(group);
    localStorage.setItem(ACTIVE_GROUP_KEY, group.id);
    await loadData();
    return group;
  };

  const leaveGroup = async () => {
    if (!user || !activeGroup) return;

    if (!isSupabaseConfigured) {
      MockStorageEngine.leaveGroup(activeGroup.id, user.id);
      setActiveGroup(null);
      localStorage.removeItem(ACTIVE_GROUP_KEY);
      await loadData();
      return;
    }

    await supabase
      .from('group_members')
      .delete()
      .eq('group_id', activeGroup.id)
      .eq('user_id', user.id);

    setActiveGroup(null);
    localStorage.removeItem(ACTIVE_GROUP_KEY);
    await loadData();
  };

  const recordSession = async (sessionDate: string, results: { userId: string; wins: number }[]): Promise<Session> => {
    if (!user || !activeGroup) throw new Error('No active group or user');

    if (!isSupabaseConfigured) {
      const created = MockStorageEngine.recordSession(activeGroup.id, user.id, sessionDate, results);
      await loadData();
      return created;
    }

    const { data: sessionId, error } = await supabase.rpc('record_session_atomic', {
      p_group_id: activeGroup.id,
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

  const reviseSession = async (sessionId: string, sessionDate: string, results: { userId: string; wins: number }[]): Promise<Session> => {
    if (!user || !activeGroup) throw new Error('No active group or user');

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
    if (!user || !activeGroup) throw new Error('No active group or user');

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

  const checkDuplicate = (sessionDate: string, participantIds: string[]): Session | null => {
    if (!activeGroup) return null;
    if (!isSupabaseConfigured) {
      return MockStorageEngine.checkDuplicateSession(activeGroup.id, sessionDate, participantIds);
    }
    const matchingDate = sessions.find(s => s.session_date === sessionDate);
    if (!matchingDate) return null;

    const participants = (matchingDate.results || []).map(r => r.user_id);
    const overlaps = participantIds.filter(id => participants.includes(id));
    return overlaps.length > 0 ? matchingDate : null;
  };

  const getPlayerStats = (userId: string): PlayerStats => {
    if (!activeGroup) {
      return {
        user_id: userId,
        display_name: 'Player',
        avatar_url: null,
        total_wins: 0,
        total_sessions: 0,
        total_matches: 0,
        win_rate: 0,
        current_streak: 0,
        best_session_wins: 0,
      };
    }
    if (!isSupabaseConfigured) {
      return MockStorageEngine.getPlayerStats(activeGroup.id, userId);
    }
    const entry = leaderboard.find(l => l.user_id === userId);
    const userMember = members.find(m => m.user_id === userId);

    return {
      user_id: userId,
      display_name: userMember?.profile?.display_name || entry?.display_name || 'Player',
      avatar_url: userMember?.profile?.avatar_url || entry?.avatar_url || null,
      total_wins: entry?.total_wins || 0,
      total_sessions: entry?.total_sessions || 0,
      total_matches: entry?.total_matches || 0,
      win_rate: entry?.win_rate || 0,
      current_streak: entry?.current_streak || 0,
      best_session_wins: 0,
    };
  };

  const pendingSessions = sessions.filter(s => s.status === 'pending');
  const pendingSessionsCount = pendingSessions.length;

  const myPendingVoteCount = pendingSessions.filter(s => {
    if (!user) return false;
    // Submitter cannot vote
    if (s.created_by === user.id) return false;
    // Must be participant
    const isParticipant = (s.results || []).some(r => r.user_id === user.id);
    if (!isParticipant) return false;
    // Has not voted yet
    const hasVoted = (s.votes || []).some(v => v.user_id === user.id);
    return !hasVoted;
  }).length;

  return (
    <GroupContext.Provider
      value={{
        activeGroup,
        members,
        sessions,
        leaderboard,
        auditLogs,
        loading,
        refreshGroupData,
        createGroup,
        joinGroup,
        leaveGroup,
        recordSession,
        reviseSession,
        castVote,
        checkDuplicate,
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
