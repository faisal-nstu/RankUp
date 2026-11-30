import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, CheckSquare, Percent, Trophy, Sparkles } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export const SimpleDashboardScreen: React.FC = () => {
  const { user } = useAuth();
  const { activeGroup, leaderboard, myPendingVoteCount } = useGroup();
  const { themeConfig } = useTheme();
  
  // Toggle between 'wins' and 'percentage'
  const [viewMode, setViewMode] = useState<'wins' | 'percentage'>('wins');

  if (!activeGroup) {
    return (
      <div className="bg-card border border-card-border p-6 rounded-2xl text-center max-w-sm mx-auto mt-8">
        <h2 className="text-lg font-bold text-white mb-2">No Group Joined</h2>
        <p className="text-slate-400 text-xs mb-4">
          Please join or create a group to view rankings.
        </p>
        <Link
          to="/members"
          className="px-4 py-2 bg-primary text-primary-foreground font-bold rounded-xl text-xs inline-block"
        >
          Go to Members / Groups
        </Link>
      </div>
    );
  }

  // Sort leaderboard by selected viewMode
  const sortedList = [...leaderboard].sort((a, b) => {
    if (viewMode === 'wins') {
      return b.total_wins - a.total_wins;
    } else {
      return b.win_rate - a.win_rate;
    }
  });

  return (
    <div className="max-w-md mx-auto space-y-5 animate-fadeIn">
      {/* Pending votes alert banner if needed */}
      {myPendingVoteCount > 0 && (
        <Link
          to="/approvals"
          className="flex items-center justify-between p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-amber-300 text-xs hover:bg-amber-500/20 transition shadow-sm"
        >
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span className="font-medium">You have {myPendingVoteCount} session log{myPendingVoteCount > 1 ? 's' : ''} to approve</span>
          </div>
          <span className="font-bold underline text-[11px] shrink-0">Review →</span>
        </Link>
      )}

      {/* Main Ranking Card with Bold Styling */}
      <div className="bg-card border border-card-border rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-card-border/80 flex items-center justify-between bg-surface-100/40">
          <div>
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-primary" />
              <h1 className="text-lg font-black text-white tracking-tight uppercase">
                All-Time Ranking
              </h1>
            </div>
            <p className="text-xs text-slate-400 truncate max-w-[170px] mt-0.5">
              {activeGroup.name}
            </p>
          </div>

          {/* Bold Toggle Button: Wins vs Win % */}
          <button
            onClick={() => setViewMode(prev => (prev === 'wins' ? 'percentage' : 'wins'))}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-200 hover:bg-surface-100 border border-card-border rounded-xl text-xs font-bold text-slate-100 transition active:scale-95 shadow-sm"
          >
            {viewMode === 'wins' ? (
              <>
                <Percent className="w-3.5 h-3.5 text-primary" />
                <span>Show Win %</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                <span>Show Wins</span>
              </>
            )}
          </button>
        </div>

        {/* Clean Ranking List: Name at Left, Number at Right */}
        <div className="divide-y divide-card-border">
          {sortedList.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs">
              No approved wins recorded yet. Use the "Log Wins in Session" button below to record the first match!
            </div>
          ) : (
            sortedList.map((player, index) => {
              const isCurrentUser = player.user_id === user?.id;
              const isFirst = index === 0 && player.total_wins > 0;
              return (
                <div
                  key={player.user_id}
                  className={`flex items-center justify-between p-4 hover:bg-surface-100/40 transition-colors ${
                    isCurrentUser ? 'bg-primary/5' : ''
                  }`}
                >
                  {/* Left: Rank & Name */}
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                        isFirst
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'bg-surface-200 text-slate-400'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-100 tracking-tight">
                        {player.display_name}
                      </span>
                      {isCurrentUser && (
                        <span className="text-[10px] uppercase font-black text-primary bg-primary/20 px-1.5 py-0.2 rounded-md">
                          You
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: Number (Wins or %) */}
                  <div className="text-right">
                    {viewMode === 'wins' ? (
                      <span className="text-lg font-black text-white">
                        {player.total_wins} <span className="text-xs font-medium text-slate-400">wins</span>
                      </span>
                    ) : (
                      <span className="text-lg font-black text-primary">
                        {player.win_rate.toFixed(1)}%
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Bold Primary CTA Button on Home Page */}
      <Link
        to="/record"
        className="w-full py-4 bg-primary hover:bg-primary-hover text-primary-foreground font-black text-base rounded-2xl flex items-center justify-center gap-2.5 shadow-bold transition-all transform active:scale-95"
      >
        <PlusCircle className="w-5 h-5 font-bold" />
        <span>Log Wins in Session</span>
      </Link>
    </div>
  );
};
