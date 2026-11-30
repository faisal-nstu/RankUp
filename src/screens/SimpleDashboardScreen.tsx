import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, ArrowRight } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export const SimpleDashboardScreen: React.FC = () => {
  const { user } = useAuth();
  const { activeGroup, leaderboard, myPendingVoteCount } = useGroup();
  const { theme } = useTheme();
  
  // Toggle between 'wins' and 'percentage'
  const [viewMode, setViewMode] = useState<'wins' | 'percentage'>('wins');

  const isYellow = theme === 'black-yellow';

  if (!activeGroup) {
    return (
      <div
        className={`p-6 rounded-none text-center max-w-sm mx-auto mt-8 border-2 ${
          isYellow ? 'bg-black text-white border-black' : 'bg-white text-black border-white'
        }`}
      >
        <h2 className="text-lg font-black uppercase tracking-tight mb-2">No Group Joined</h2>
        <p className="text-xs opacity-70 mb-4 font-mono">
          Please join or create a group to view rankings.
        </p>
        <Link
          to="/members"
          className={`px-4 py-2 font-black uppercase text-xs inline-block rounded-none ${
            isYellow ? 'bg-white text-black' : 'bg-black text-white'
          }`}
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
      {/* Flight Pass / Big Airport Code Title Banner like "NYC to LA" */}
      <div className={`p-4 border-2 rounded-none ${isYellow ? 'border-black text-black' : 'border-white text-white'}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest opacity-60">LEAGUE DIVISION</p>
            <h2 className="text-3xl font-black uppercase tracking-tighter leading-none mt-0.5">
              ALL-TIME
            </h2>
            <p className="text-xs font-bold uppercase tracking-wider mt-1 opacity-80">
              {activeGroup.name}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-black uppercase tracking-widest opacity-60">MODE</p>
            <button
              onClick={() => setViewMode(prev => (prev === 'wins' ? 'percentage' : 'wins'))}
              className={`mt-1 px-3 py-1.5 font-mono text-xs font-black uppercase tracking-wider border-2 rounded-none transition-all active:scale-95 ${
                isYellow
                  ? 'bg-black text-white border-black hover:bg-black/90'
                  : 'bg-white text-black border-white hover:bg-white/90'
              }`}
            >
              {viewMode === 'wins' ? 'SHOW %' : 'SHOW WINS'}
            </button>
          </div>
        </div>
      </div>

      {/* Pending votes alert if any */}
      {myPendingVoteCount > 0 && (
        <Link
          to="/approvals"
          className={`flex items-center justify-between p-3.5 border-2 rounded-none transition-all font-mono text-xs ${
            isYellow
              ? 'bg-black text-white border-black hover:bg-black/90'
              : 'bg-white text-black border-white hover:bg-white/90'
          }`}
        >
          <span className="font-black uppercase tracking-wide">
            ★ {myPendingVoteCount} session log awaiting your vote
          </span>
          <span className="font-black underline flex items-center gap-1 uppercase">
            Vote <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>
      )}

      {/* Square Black Box (or Square White Box in Monochrome) matching the flight booking card */}
      <div
        className={`rounded-none border-2 shadow-2xl overflow-hidden ${
          isYellow
            ? 'bg-black text-white border-black'
            : 'bg-white text-black border-white'
        }`}
      >
        {/* Ticket Barcode / Header Strip */}
        <div className={`p-4 border-b-2 flex items-center justify-between font-mono text-xs ${
          isYellow ? 'border-white/20' : 'border-black/20'
        }`}>
          <div>
            <span className="font-black uppercase tracking-widest text-[11px]">STANDINGS BOARD</span>
            <p className="text-[10px] opacity-60 uppercase">SORTED BY {viewMode === 'wins' ? 'TOTAL WINS' : 'WIN PERCENTAGE'}</p>
          </div>
          <span className="font-mono text-xs font-black tracking-widest opacity-80">
            |||| ||||| ||||
          </span>
        </div>

        {/* Clean Ranking List: Name at Left, Number at Right inside the square box */}
        <div className={`divide-y-2 ${isYellow ? 'divide-white/10' : 'divide-black/10'}`}>
          {sortedList.length === 0 ? (
            <div className="p-8 text-center text-xs font-mono opacity-60">
              NO APPROVED SESSIONS RECORDED YET.
            </div>
          ) : (
            sortedList.map((player, index) => {
              const isCurrentUser = player.user_id === user?.id;
              return (
                <div
                  key={player.user_id}
                  className={`flex items-center justify-between p-4 px-5 transition-colors ${
                    isCurrentUser ? (isYellow ? 'bg-white/10' : 'bg-black/10') : ''
                  }`}
                >
                  {/* Left: Position & Name */}
                  <div className="flex items-center gap-3">
                    <span className="w-6 font-mono text-sm font-black opacity-60">
                      0{index + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-lg tracking-tight uppercase">
                        {player.display_name}
                      </span>
                      {isCurrentUser && (
                        <span className={`text-[9px] font-black uppercase font-mono px-1 py-0.5 border ${
                          isYellow ? 'border-white text-white' : 'border-black text-black'
                        }`}>
                          YOU
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: Big Bold Number */}
                  <div className="text-right">
                    {viewMode === 'wins' ? (
                      <span className="text-2xl font-black font-mono tracking-tighter">
                        {player.total_wins}
                        <span className="text-[11px] font-bold opacity-60 ml-1 uppercase">W</span>
                      </span>
                    ) : (
                      <span className="text-2xl font-black font-mono tracking-tighter">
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

      {/* Prominent Square "SEARCH FLIGHTS" style Primary Action Button */}
      <Link
        to="/record"
        className={`w-full py-4 font-black uppercase tracking-widest text-sm rounded-none border-2 flex items-center justify-center gap-2 transition-all transform active:scale-95 shadow-xl ${
          isYellow
            ? 'bg-black text-white border-black hover:bg-black/90'
            : 'bg-white text-black border-white hover:bg-white/90'
        }`}
      >
        <PlusCircle className="w-4 h-4" />
        <span>LOG WINS IN SESSION</span>
      </Link>
    </div>
  );
};
