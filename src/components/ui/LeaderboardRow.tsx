import React from 'react';
import { LeaderboardEntry } from '../../types/database';
import { PlayerAvatar } from './PlayerAvatar';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';

interface LeaderboardRowProps {
  entry: LeaderboardEntry;
  index: number;
  viewMode: 'wins' | 'percentage';
  isCurrentUser: boolean;
}

export const LeaderboardRow: React.FC<LeaderboardRowProps> = ({
  entry,
  index,
  viewMode,
  isCurrentUser,
}) => {
  const isTopThree = index < 3;
  const rankLabel = String(index + 1).padStart(2, '0');

  return (
    <div
      className={cn(
        'group flex items-center justify-between p-4 px-5 border-b-2 border-deep-black transition-all hover:bg-deep-black hover:text-white',
        isCurrentUser ? 'bg-primary/20' : 'bg-transparent',
        isTopThree && 'font-bold'
      )}
    >
      {/* Left Column: Big Rank & Player */}
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        <span
          className={cn(
            'w-8 font-mono text-base sm:text-lg font-black tracking-tighter shrink-0 select-none',
            isTopThree ? 'text-deep-black group-hover:text-primary font-black' : 'text-deep-black/60 group-hover:text-white/60'
          )}
        >
          {rankLabel}
        </span>

        <PlayerAvatar
          displayName={entry.display_name}
          avatarUrl={entry.avatar_url}
          size="sm"
          className="group-hover:border-primary"
        />

        <div className="truncate min-w-0">
          <div className="flex items-center gap-2">
            <Link
              to={`/player/${entry.user_id}`}
              className="font-display font-black text-base sm:text-lg tracking-tight uppercase hover:underline truncate"
            >
              {entry.display_name}
            </Link>
            {isCurrentUser && (
              <span className="font-mono text-[9px] font-black uppercase px-1.5 py-0.5 border border-deep-black group-hover:border-primary bg-primary text-deep-black tracking-wider">
                YOU
              </span>
            )}
          </div>
          <p className="font-mono text-[11px] text-deep-black/60 group-hover:text-white/60 tracking-wider uppercase truncate">
            {entry.total_sessions} SESS • {entry.total_matches} MATCHES
          </p>
        </div>
      </div>

      {/* Right Column: Oversized Numeric Stat */}
      <div className="text-right shrink-0 pl-3">
        {viewMode === 'wins' ? (
          <div className="font-display font-black text-2xl sm:text-3xl tracking-tighter leading-none">
            {entry.total_wins}
            <span className="font-mono text-xs font-bold text-deep-black/70 group-hover:text-primary uppercase ml-1">
              W
            </span>
          </div>
        ) : (
          <div className="font-display font-black text-2xl sm:text-3xl tracking-tighter leading-none text-deep-black group-hover:text-primary">
            {entry.win_rate.toFixed(1)}%
          </div>
        )}
      </div>
    </div>
  );
};
