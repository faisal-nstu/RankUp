import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Trophy, 
  Crown, 
  Medal, 
  Clock, 
  PlusCircle, 
  AlertCircle, 
  Flame, 
  ArrowRight,
  Sparkles,
  Users
} from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../lib/utils';

export const DashboardScreen: React.FC = () => {
  const { user } = useAuth();
  const { 
    activeGroup, 
    leaderboard, 
    sessions, 
    pendingSessionsCount, 
    myPendingVoteCount 
  } = useGroup();

  if (!activeGroup) {
    return (
      <div className="bg-card border border-card-border p-8 rounded-2xl text-center max-w-lg mx-auto mt-12">
        <Users className="w-12 h-12 text-primary mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">Welcome to UNO League</h2>
        <p className="text-slate-400 text-sm mb-6">
          You are not currently part of any UNO group. Create a new group or join an existing one using an invite code.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to="/group"
            className="px-5 py-2.5 bg-primary text-white font-medium rounded-xl hover:bg-primary-hover text-sm transition"
          >
            Create or Join Group
          </Link>
        </div>
      </div>
    );
  }

  const approvedSessions = sessions.filter(s => s.status === 'approved');
  const recentSessions = sessions.slice(0, 4);

  const totalApprovedSessions = approvedSessions.length;
  const totalMatchesRecorded = approvedSessions.reduce((acc, s) => acc + s.total_matches, 0);
  const totalWinsRecorded = leaderboard.reduce((acc, l) => acc + l.total_wins, 0);

  const topThree = leaderboard.slice(0, 3);
  const restOfLeaderboard = leaderboard.slice(3);

  const getRankBadge = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="w-5 h-5 text-amber-400 fill-amber-400/20" />;
      case 2:
        return <Medal className="w-5 h-5 text-slate-300" />;
      case 3:
        return <Medal className="w-5 h-5 text-amber-600" />;
      default:
        return <span className="font-bold text-slate-400 text-sm">#{rank}</span>;
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Banner Alert if Votes Pending */}
      {myPendingVoteCount > 0 && (
        <div className="bg-gradient-to-r from-amber-500/20 to-amber-600/10 border border-amber-500/30 rounded-2xl p-4 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold text-white text-sm">
                You have {myPendingVoteCount} session{myPendingVoteCount > 1 ? 's' : ''} awaiting your vote!
              </p>
              <p className="text-xs text-amber-300/80">
                Peer approval is required before wins are counted towards the leaderboard.
              </p>
            </div>
          </div>
          <Link
            to="/approvals"
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shadow-md"
          >
            Review & Vote <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Header and Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <span>{activeGroup.name}</span>
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Cumulative wins across all peer-approved UNO game nights.
          </p>
        </div>

        <Link
          to="/record"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-xl font-bold text-sm shadow-lg shadow-primary/20 transition-all transform active:scale-95"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Record New Session</span>
        </Link>
      </div>

      {/* Aggregate Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <div className="bg-card border border-card-border p-4 rounded-2xl">
          <p className="text-xs font-medium text-slate-400">Total Approved Wins</p>
          <p className="text-2xl md:text-3xl font-black text-purple-400 mt-1">{totalWinsRecorded}</p>
        </div>
        <div className="bg-card border border-card-border p-4 rounded-2xl">
          <p className="text-xs font-medium text-slate-400">Total Matches</p>
          <p className="text-2xl md:text-3xl font-black text-blue-400 mt-1">{totalMatchesRecorded}</p>
        </div>
        <div className="bg-card border border-card-border p-4 rounded-2xl">
          <p className="text-xs font-medium text-slate-400">Approved Sessions</p>
          <p className="text-2xl md:text-3xl font-black text-emerald-400 mt-1">{totalApprovedSessions}</p>
        </div>
        <div className="bg-card border border-card-border p-4 rounded-2xl">
          <p className="text-xs font-medium text-slate-400">Pending Approvals</p>
          <p className="text-2xl md:text-3xl font-black text-amber-400 mt-1">{pendingSessionsCount}</p>
        </div>
      </div>

      {/* Top 3 Podium Highlights */}
      {topThree.length > 0 && (
        <section>
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Top Champions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topThree.map((player) => {
              const isFirst = player.rank === 1;
              const isSecond = player.rank === 2;
              return (
                <div
                  key={player.user_id}
                  className={`relative overflow-hidden rounded-2xl p-5 border transition-all ${
                    isFirst
                      ? 'bg-gradient-to-b from-amber-500/10 via-card to-card border-amber-500/40 shadow-xl shadow-amber-500/5'
                      : isSecond
                      ? 'bg-gradient-to-b from-slate-300/10 via-card to-card border-slate-400/30'
                      : 'bg-gradient-to-b from-amber-700/10 via-card to-card border-amber-700/30'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-surface-100">
                      {getRankBadge(player.rank)}
                      <span>Rank {player.rank}</span>
                    </span>
                    {player.current_streak > 1 && (
                      <span className="flex items-center gap-1 text-xs text-orange-400 font-semibold bg-orange-400/10 px-2 py-0.5 rounded-full">
                        <Flame className="w-3.5 h-3.5" />
                        {player.current_streak} Streak
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    <Link to={`/player/${player.user_id}`}>
                      <img
                        src={player.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${player.user_id}`}
                        alt={player.display_name}
                        className={`w-14 h-14 rounded-2xl p-0.5 border-2 ${
                          isFirst ? 'border-amber-400 ring-4 ring-amber-400/20' : 'border-card-border'
                        } bg-surface-200 object-cover`}
                      />
                    </Link>
                    <div>
                      <Link
                        to={`/player/${player.user_id}`}
                        className="font-bold text-white text-base hover:text-purple-300 transition truncate block max-w-[140px]"
                      >
                        {player.display_name}
                      </Link>
                      <p className="text-xs text-slate-400">{player.total_sessions} Sessions Played</p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-card-border/60 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-slate-400">Approved Wins</p>
                      <p className="text-xl font-black text-white">{player.total_wins}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">Win Rate</p>
                      <p className="text-sm font-bold text-purple-300">{player.win_rate.toFixed(1)}%</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Full Leaderboard Table */}
      <section className="bg-card border border-card-border rounded-2xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-card-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-white">All-Time Cumulative Leaderboard</h2>
          </div>
          <span className="text-xs text-slate-400">Derived strictly from approved sessions</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-100/70 text-slate-400 text-xs uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4 w-16 text-center">Rank</th>
                <th className="py-3 px-4">Player</th>
                <th className="py-3 px-4 text-center">Approved Wins</th>
                <th className="py-3 px-4 text-center">Sessions</th>
                <th className="py-3 px-4 text-center">Matches</th>
                <th className="py-3 px-4 text-center">Win %</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border">
              {leaderboard.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No approved sessions yet. Submit a session and have peers approve it!
                  </td>
                </tr>
              ) : (
                leaderboard.map((entry) => {
                  const isCurrentUser = entry.user_id === user?.id;
                  return (
                    <tr
                      key={entry.user_id}
                      className={`hover:bg-surface-100/40 transition-colors ${
                        isCurrentUser ? 'bg-primary/5' : ''
                      }`}
                    >
                      <td className="py-3 px-4 text-center font-bold">
                        <div className="flex items-center justify-center">
                          {getRankBadge(entry.rank)}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <Link to={`/player/${entry.user_id}`} className="flex items-center gap-3">
                          <img
                            src={entry.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${entry.user_id}`}
                            alt={entry.display_name}
                            className="w-9 h-9 rounded-xl bg-surface-200 border border-card-border"
                          />
                          <div>
                            <span className="font-semibold text-slate-100 hover:text-purple-300 transition">
                              {entry.display_name}
                            </span>
                            {isCurrentUser && (
                              <span className="ml-2 text-[10px] uppercase font-bold text-primary bg-primary/20 px-1.5 py-0.5 rounded">
                                You
                              </span>
                            )}
                          </div>
                        </Link>
                      </td>
                      <td className="py-3 px-4 text-center font-black text-slate-100 text-base">
                        {entry.total_wins}
                      </td>
                      <td className="py-3 px-4 text-center text-slate-300">
                        {entry.total_sessions}
                      </td>
                      <td className="py-3 px-4 text-center text-slate-300">
                        {entry.total_matches}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-purple-400">
                        {entry.win_rate.toFixed(1)}%
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          to={`/player/${entry.user_id}`}
                          className="text-xs text-primary hover:text-primary-light font-medium"
                        >
                          View Stats →
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Sessions Overview */}
      <section className="bg-card border border-card-border rounded-2xl p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-white">Recent Game Sessions</h2>
          </div>
          <Link to="/history" className="text-xs text-primary hover:text-primary-light font-medium">
            View All ({sessions.length}) →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {recentSessions.length === 0 ? (
            <p className="text-slate-500 text-sm py-4 col-span-2 text-center">No sessions recorded yet.</p>
          ) : (
            recentSessions.map((session) => (
              <Link
                key={session.id}
                to={`/session/${session.id}`}
                className="p-4 rounded-xl bg-surface-100/50 border border-card-border hover:border-primary/40 transition block"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-white text-sm">
                    {formatDate(session.session_date)}
                  </span>
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      session.status === 'approved'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : session.status === 'pending'
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        : 'bg-red-500/20 text-red-400 border border-red-500/30'
                    }`}
                  >
                    {session.status}
                  </span>
                </div>

                <p className="text-xs text-slate-400 mb-2">
                  Recorded by {session.creator?.display_name || 'Member'} • {session.total_matches} total matches
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {(session.results || []).map((res) => (
                    <span
                      key={res.user_id}
                      className="text-xs px-2 py-0.5 bg-surface-200 text-slate-300 rounded font-medium"
                    >
                      {res.profile?.display_name || 'Player'}: <strong className="text-white">{res.wins}w</strong>
                    </span>
                  ))}
                </div>
              </Link>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
