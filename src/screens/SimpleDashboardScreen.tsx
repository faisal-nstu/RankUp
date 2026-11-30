import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, CheckSquare, Percent, Trophy, Sparkles, ArrowRight } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';

export const SimpleDashboardScreen: React.FC = () => {
  const { user } = useAuth();
  const { activeGroup, leaderboard, myPendingVoteCount } = useGroup();
  
  // Toggle between 'wins' and 'percentage'
  const [viewMode, setViewMode] = useState<'wins' | 'percentage'>('wins');

  if (!activeGroup) {
    return (
      <div className="bg-black text-white p-6 rounded-3xl text-center max-w-sm mx-auto mt-8 shadow-2xl">
        <h2 className="text-lg font-black uppercase mb-2">No Group Joined</h2>
        <p className="text-white/70 text-xs mb-4">
          Please join or create a group to view rankings.
        </p>
        <Link
          to="/members"
          className="px-5 py-2.5 bg-white text-black font-black rounded-2xl text-xs inline-block"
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
    <div className="max-w-md mx-auto space-y-4 animate-fadeIn">
      {/* Pending votes alert banner if needed */}
      {myPendingVoteCount > 0 && (
        <Link
          to="/approvals"
          className="flex items-center justify-between p-3.5 bg-black text-white rounded-2xl shadow-xl transition active:scale-95 border-2 border-black"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-full bg-white text-black flex items-center justify-center font-black text-xs">
              !
            </div>
            <span className="font-bold text-xs tracking-tight">
              {myPendingVoteCount} session log{myPendingVoteCount > 1 ? 's' : ''} awaiting your vote
            </span>
          </div>
          <span className="font-black text-xs flex items-center gap-1 bg-white/20 px-2.5 py-1 rounded-xl">
            Vote <ArrowRight className="w-3 h-3" />
          </span>
        </Link>
      )}

      {/* Main Ranking Card in Bold High-Contrast Ticket / Neo-Brutalist Flight-App Style */}
      <div className="bg-black text-white rounded-[28px] shadow-2xl overflow-hidden border-2 border-black">
        {/* Ticket-style Top Bar */}
        <div className="p-5 pb-4 border-b border-white/15 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-400" />
              <h1 className="text-xl font-black uppercase tracking-tight">
                All-Time Ranking
              </h1>
            </div>
            <p className="text-xs font-semibold text-white/60 tracking-wider uppercase mt-0.5">
              {activeGroup.name}
            </p>
          </div>

          {/* Bold Pill Toggle: Wins vs Win % */}
          <button
            onClick={() => setViewMode(prev => (prev === 'wins' ? 'percentage' : 'wins'))}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-black rounded-full text-xs font-black transition active:scale-95 shadow-md"
          >
            {viewMode === 'wins' ? (
              <>
                <Percent className="w-3.5 h-3.5" />
                <span>Win %</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Wins</span>
              </>
            )}
          </button>
        </div>

        {/* High-Contrast Ranking Rows: Name Left, Bold Number Right */}
        <div className="divide-y divide-white/10">
          {sortedList.length === 0 ? (
            <div className="p-8 text-center text-white/60 text-xs font-medium">
              No approved wins recorded yet. Use the "Log Wins in Session" button below to record the first match!
            </div>
          ) : (
            sortedList.map((player, index) => {
              const isCurrentUser = player.user_id === user?.id;
              const isFirst = index === 0 && player.total_wins > 0;
              return (
                <div
                  key={player.user_id}
                  className={`flex items-center justify-between p-4 px-5 transition-colors ${
                    isCurrentUser ? 'bg-white/10' : 'hover:bg-white/5'
                  }`}
                >
                  {/* Left: Rank & Name */}
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                        isFirst
                          ? 'bg-white text-black shadow-md'
                          : 'bg-white/15 text-white/80'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-base text-white tracking-tight">
                        {player.display_name}
                      </span>
                      {isCurrentUser && (
                        <span className="text-[10px] uppercase font-black bg-white text-black px-1.5 py-0.2 rounded">
                          You
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: Number (Wins or %) */}
                  <div className="text-right">
                    {viewMode === 'wins' ? (
                      <span className="text-2xl font-black text-white tracking-tight">
                        {player.total_wins}
                        <span className="text-xs font-semibold text-white/60 ml-1 uppercase">w</span>
                      </span>
                    ) : (
                      <span className="text-2xl font-black text-white tracking-tight">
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

      {/* Bold Flight-App Style "SEARCH FLIGHTS" / "LOG SESSION" Primary Button */}
      <Link
        to="/record"
        className="w-full py-4 bg-black text-white font-black text-base rounded-2xl flex items-center justify-center gap-2.5 shadow-2xl transition-all transform active:scale-95 border-2 border-black uppercase tracking-wider"
      >
        <PlusCircle className="w-5 h-5 font-bold" />
        <span>Log Wins in Session</span>
      </Link>
    </div>
  );
};
