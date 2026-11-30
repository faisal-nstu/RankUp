import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  Trophy, 
  Flame, 
  Gamepad2, 
  Percent, 
  Target, 
  Calendar,
  Edit2,
  Check,
  ArrowRight
} from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../lib/utils';

export const PlayerProfileScreen: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const { user, updateProfile } = useAuth();
  const { getPlayerStats, sessions, members } = useGroup();

  const targetId = userId || user?.id || '';
  const stats = getPlayerStats(targetId);
  const isOwnProfile = user?.id === targetId;

  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(stats.display_name);

  // Filter approved sessions this player participated in
  const participatedApprovedSessions = sessions.filter(s => 
    s.status === 'approved' && (s.results || []).some(r => r.user_id === targetId)
  );

  const handleSaveProfile = async () => {
    if (!displayName.trim()) return;
    await updateProfile(displayName.trim());
    setIsEditing(false);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
      {/* Profile Header Card */}
      <div className="bg-card border border-card-border p-6 rounded-2xl shadow-xl flex flex-col sm:flex-row items-center gap-6">
        <div className="relative">
          <img
            src={stats.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${targetId}`}
            alt={stats.display_name}
            className="w-24 h-24 rounded-2xl bg-surface-200 border-2 border-primary/50 shadow-lg object-cover"
          />
          {stats.current_streak > 1 && (
            <div className="absolute -bottom-2 -right-2 bg-orange-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-0.5 shadow-md">
              <Flame className="w-3 h-3" />
              <span>{stats.current_streak} STREAK</span>
            </div>
          )}
        </div>

        <div className="flex-1 text-center sm:text-left">
          {isEditing ? (
            <div className="flex items-center gap-2 justify-center sm:justify-start">
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="bg-surface-100 border border-card-border rounded-lg px-3 py-1.5 text-white text-base font-bold focus:outline-none focus:border-primary"
              />
              <button
                onClick={handleSaveProfile}
                className="p-2 bg-primary text-white rounded-lg hover:bg-primary-hover"
              >
                <Check className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 justify-center sm:justify-start">
              <h1 className="text-2xl font-black text-white">{stats.display_name}</h1>
              {isOwnProfile && (
                <button
                  onClick={() => {
                    setDisplayName(stats.display_name);
                    setIsEditing(true);
                  }}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-surface-100 transition"
                  title="Edit Display Name"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          <p className="text-xs text-slate-400 mt-1">
            Official UNO League Competitor
          </p>

          <div className="flex flex-wrap gap-2 mt-4 justify-center sm:justify-start">
            <span className="px-3 py-1 bg-surface-100 text-purple-300 rounded-full text-xs font-semibold border border-card-border">
              {stats.total_sessions} Sessions Played
            </span>
            <span className="px-3 py-1 bg-surface-100 text-blue-300 rounded-full text-xs font-semibold border border-card-border">
              {stats.total_matches} Total Matches
            </span>
          </div>
        </div>
      </div>

      {/* Stats KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-card border border-card-border p-4 rounded-2xl">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
            <Trophy className="w-4 h-4 text-purple-400" />
            <span>Total Wins</span>
          </div>
          <p className="text-2xl font-black text-white">{stats.total_wins}</p>
        </div>

        <div className="bg-card border border-card-border p-4 rounded-2xl">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
            <Percent className="w-4 h-4 text-emerald-400" />
            <span>Win Rate</span>
          </div>
          <p className="text-2xl font-black text-emerald-400">{stats.win_rate.toFixed(1)}%</p>
          <span className="text-[10px] text-slate-500">Wins / Matches</span>
        </div>

        <div className="bg-card border border-card-border p-4 rounded-2xl">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
            <Flame className="w-4 h-4 text-orange-400" />
            <span>Win Streak</span>
          </div>
          <p className="text-2xl font-black text-orange-400">{stats.current_streak}</p>
          <span className="text-[10px] text-slate-500">Consecutive wins</span>
        </div>

        <div className="bg-card border border-card-border p-4 rounded-2xl">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
            <Target className="w-4 h-4 text-blue-400" />
            <span>Best Session</span>
          </div>
          <p className="text-2xl font-black text-blue-400">{stats.best_session_wins} <span className="text-xs font-normal">wins</span></p>
        </div>
      </div>

      {/* Recent Approved Sessions for this player */}
      <div className="bg-card border border-card-border rounded-2xl p-5 shadow-xl space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Calendar className="w-4 h-4 text-primary" />
          Recent Performance History (Approved Only)
        </h2>

        <div className="space-y-2">
          {participatedApprovedSessions.length === 0 ? (
            <p className="text-slate-500 text-xs py-4 text-center">
              No approved sessions on record for this player yet.
            </p>
          ) : (
            participatedApprovedSessions.map(session => {
              const myResult = (session.results || []).find(r => r.user_id === targetId);
              const maxWins = Math.max(...(session.results || []).map(r => r.wins), 0);
              const isSessionWinner = myResult?.wins === maxWins && (myResult?.wins || 0) > 0;

              return (
                <Link
                  key={session.id}
                  to={`/session/${session.id}`}
                  className="flex items-center justify-between p-3 rounded-xl bg-surface-100/60 border border-card-border hover:border-primary/40 transition block"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">
                        {formatDate(session.session_date)}
                      </span>
                      {isSessionWinner && (
                        <span className="text-[10px] font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full uppercase">
                          Winner
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-slate-400">
                      Session total: {session.total_matches} matches
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-base font-black text-purple-300">
                      {myResult?.wins || 0} wins
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-500" />
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
