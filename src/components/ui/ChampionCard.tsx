import React from 'react';
import { LeaderboardEntry } from '../../types/database';
import { PlayerAvatar } from './PlayerAvatar';
import { Trophy, Flame, Crown } from 'lucide-react';
import { Link } from 'react-router-dom';

interface ChampionCardProps {
  champion: LeaderboardEntry;
  totalMatches: number;
}

export const ChampionCard: React.FC<ChampionCardProps> = ({ champion, totalMatches }) => {
  return (
    <div className="relative border-4 border-deep-black bg-deep-black text-white p-6 shadow-brutal-lg overflow-hidden">
      {/* Halftone texture overlay in gold */}
      <div className="absolute inset-0 bg-halftone-dark bg-halftone-sm opacity-25 pointer-events-none" />

      {/* Decorative Stamp Tag */}
      <div className="flex items-center justify-between pb-4 border-b border-white/20 relative z-10">
        <div className="flex items-center gap-2">
          <span className="bg-primary text-deep-black font-display font-black text-xs px-2.5 py-1 tracking-widest uppercase">
            REIGNING CHAMPION
          </span>
          <span className="font-mono text-xs text-primary/80 tracking-widest uppercase">
            RANK #01
          </span>
        </div>
        <Crown className="w-5 h-5 text-primary" />
      </div>

      {/* Main Champion Typography & Visual Block */}
      <div className="py-5 relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          <PlayerAvatar
            displayName={champion.display_name}
            avatarUrl={champion.avatar_url}
            size="xl"
            isChampion
            className="border-primary"
          />
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-primary font-bold">
              PLAYER NAME
            </p>
            <Link
              to={`/player/${champion.user_id}`}
              className="font-display font-black text-3xl sm:text-4xl uppercase tracking-tighter hover:text-primary transition block leading-tight text-white"
            >
              {champion.display_name}
            </Link>
            <div className="flex items-center gap-3 mt-1 text-xs font-mono text-white/70">
              <span>{champion.total_sessions} SESSIONS</span>
              <span>•</span>
              <span className="text-primary font-bold">{champion.win_rate.toFixed(1)}% WIN RATE</span>
            </div>
          </div>
        </div>

        {/* Oversized Statistics Badge */}
        <div className="sm:text-right border-t sm:border-t-0 border-white/10 pt-3 sm:pt-0">
          <p className="font-mono text-[11px] uppercase tracking-widest text-white/60">
            TOTAL APPROVED WINS
          </p>
          <div className="font-display font-black text-5xl sm:text-6xl text-primary tracking-tighter leading-none mt-1">
            {champion.total_wins}
            <span className="text-xl sm:text-2xl text-white font-mono ml-1 font-bold">W</span>
          </div>
        </div>
      </div>

      {/* Bottom Ticker Strip */}
      <div className="pt-3 border-t border-white/20 flex items-center justify-between font-mono text-xs text-white/70 relative z-10">
        <span className="flex items-center gap-1.5 uppercase font-bold text-primary">
          <Flame className="w-3.5 h-3.5 fill-primary" /> DOMINATING ALL-TIME LEADERBOARD
        </span>
        <span className="uppercase text-[11px]">
          {totalMatches} LEAGUE MATCHES
        </span>
      </div>
    </div>
  );
};
