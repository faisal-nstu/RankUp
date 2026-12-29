import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Flame, Users, Trophy, AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { MockStorageEngine } from '../lib/mockStorage';
import { Game, LeaderboardEntry } from '../types/database';
import { formatPercent } from '../lib/utils';
import { PlayerAvatar } from '../components/ui/PlayerAvatar';

interface PublicCircleInfo {
  id: string;
  name: string;
  member_count: number;
  total_sessions: number;
  total_matches: number;
  games: Array<Pick<Game, 'id' | 'name'>>;
}

export const PublicCircleLeaderboardScreen: React.FC = () => {
  const { circleId } = useParams<{ circleId: string }>();

  const [info, setInfo] = useState<PublicCircleInfo | null>(null);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [selectedGameId, setSelectedGameId] = useState<string | 'all'>('all');
  const [viewMode, setViewMode] = useState<'wins' | 'percentage'>('wins');
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    const loadPublic = async () => {
      if (!circleId) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setLoading(true);
      setNotFound(false);

      try {
        if (!isSupabaseConfigured) {
          const data = MockStorageEngine.getPublicCircleData(circleId);
          if (!active) return;
          if (!data) {
            setNotFound(true);
            return;
          }

          const approved = data.sessions.filter(
            s => selectedGameId === 'all' || s.game_id === selectedGameId
          );
          const stats = data.players.map(p => {
            let totalWins = 0;
            let totalMatches = 0;
            let totalSessions = 0;
            let fifers = 0;
            for (const s of approved) {
              const r = (s.results || []).find(res => res.user_id === p.id);
              if (r) {
                totalWins += r.wins;
                totalMatches += s.total_matches;
                totalSessions += 1;
                if (r.wins >= 5) fifers += 1;
              }
            }
            return {
              user_id: p.id,
              display_name: p.display_name,
              avatar_url: p.avatar_url,
              total_wins: totalWins,
              total_matches: totalMatches,
              total_sessions: totalSessions,
              win_rate: totalMatches > 0 ? (totalWins / totalMatches) * 100 : 0,
              current_streak: 0,
              fifers,
            };
          });
          stats.sort((a, b) =>
            b.total_wins !== a.total_wins
              ? b.total_wins - a.total_wins
              : a.display_name.localeCompare(b.display_name)
          );
          let currentRank = 1;
          const ranked: LeaderboardEntry[] = stats.map((entry, i) => {
            if (i > 0 && entry.total_wins < stats[i - 1].total_wins) currentRank = i + 1;
            return { ...entry, rank: currentRank };
          });

          setInfo({
            id: data.id,
            name: data.name,
            member_count: data.memberCount,
            total_sessions: data.sessions.length,
            total_matches: data.sessions.reduce((acc, s) => acc + s.total_matches, 0),
            games: data.games.map(g => ({ id: g.id, name: g.name })),
          });
          setEntries(ranked);
        } else {
          const [{ data: circleInfo, error: infoErr }, { data: boardData, error: boardErr }] =
            await Promise.all([
              supabase.rpc('get_public_circle_info', { p_circle_id: circleId }),
              supabase.rpc('get_public_circle_leaderboard', {
                p_circle_id: circleId,
                p_game_id: selectedGameId === 'all' ? null : selectedGameId,
              }),
            ]);

          if (!active) return;
          if (infoErr) throw infoErr;
          if (boardErr) throw boardErr;

          if (!circleInfo) {
            setNotFound(true);
            return;
          }

          setInfo(circleInfo as PublicCircleInfo);
          setEntries((boardData as LeaderboardEntry[]) || []);
        }
      } catch (err) {
        console.error('Error loading public circle leaderboard:', err);
        if (active) setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadPublic();
    return () => {
      active = false;
    };
  }, [circleId, selectedGameId]);

  const sortedList = [...entries].sort((a, b) => {
    if (viewMode === 'wins') {
      if (b.total_wins !== a.total_wins) return b.total_wins - a.total_wins;
      return a.display_name.localeCompare(b.display_name);
    }
    if (b.win_rate !== a.win_rate) return b.win_rate - a.win_rate;
    return b.total_wins - a.total_wins;
  });

  return (
    <div className="min-h-screen bg-transparent text-deep-black flex flex-col">
      {/* Public Top Bar */}
      <header className="border-b-4 border-deep-black bg-primary text-deep-black">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-deep-black text-primary flex items-center justify-center border-2 border-deep-black shadow-brutal-sm">
              <Flame className="w-5 h-5 fill-primary" />
            </div>
            <div>
              <h1 className="font-display font-black text-xl tracking-tighter uppercase leading-none">
                RANKUP
              </h1>
              <p className="font-mono text-[10px] font-black uppercase tracking-widest text-deep-black/75">
                PUBLIC LEADERBOARD
              </p>
            </div>
          </div>

          <Link
            to="/"
            className="px-3 py-1.5 border-2 border-deep-black bg-warm-cream hover:bg-deep-black hover:text-primary font-display font-black text-xs uppercase tracking-wider shadow-brutal-sm transition"
          >
            OPEN APP →
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-6 space-y-5">
        {loading ? (
          <div className="border-4 border-deep-black bg-warm-cream p-10 shadow-brutal-lg text-center space-y-3">
            <div className="w-10 h-10 border-4 border-deep-black border-t-transparent animate-spin mx-auto" />
            <p className="font-mono text-xs uppercase tracking-widest">LOADING LEADERBOARD...</p>
          </div>
        ) : notFound || !info ? (
          <div className="border-4 border-deep-black bg-warm-cream p-8 shadow-brutal-lg text-center space-y-4">
            <AlertTriangle className="w-10 h-10 mx-auto text-deep-black" />
            <h2 className="font-display font-black text-2xl uppercase">CIRCLE NOT FOUND</h2>
            <p className="font-mono text-xs text-deep-black/75">
              This public leaderboard link is invalid or the circle no longer exists.
            </p>
            <Link
              to="/"
              className="inline-block px-5 py-2.5 border-2 border-deep-black bg-deep-black text-primary font-display font-black text-xs uppercase tracking-wider shadow-brutal-sm"
            >
              GO TO RANKUP
            </Link>
          </div>
        ) : (
          <>
            {/* Circle Info Strip */}
            <div className="border-4 border-deep-black bg-warm-cream p-4 shadow-brutal flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-deep-black text-primary flex items-center justify-center border-2 border-deep-black">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-mono text-[10px] font-black uppercase tracking-widest text-deep-black/60">
                    CIRCLE
                  </p>
                  <h2 className="font-display font-black text-xl uppercase tracking-tight leading-none">
                    {info.name}
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-2 font-mono text-[11px] font-black uppercase">
                <span className="px-2.5 py-1 bg-white border-2 border-deep-black">
                  {info.member_count} {info.member_count === 1 ? 'PLAYER' : 'PLAYERS'}
                </span>
                <span className="px-2.5 py-1 bg-primary border-2 border-deep-black">
                  {info.total_sessions} SESSIONS
                </span>
              </div>
            </div>

            {/* Leaderboard Card */}
            <section className="border-4 border-deep-black bg-warm-cream p-5 sm:p-6 shadow-brutal-lg space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tighter text-deep-black flex items-center gap-2">
                  <Trophy className="w-6 h-6" />
                  <span>LEADERBOARD</span>
                </h3>

                <button
                  type="button"
                  onClick={() => setViewMode(prev => (prev === 'wins' ? 'percentage' : 'wins'))}
                  aria-label="Toggle between win count (#) and win percentage (%)"
                  className="flex items-center border-2 border-deep-black bg-deep-black p-0.5 shadow-brutal-sm cursor-pointer select-none"
                >
                  <span
                    className={`px-2.5 py-1 font-mono text-xs sm:text-sm font-black transition-colors ${
                      viewMode === 'wins'
                        ? 'bg-primary text-deep-black'
                        : 'bg-deep-black text-white/60 hover:text-white'
                    }`}
                  >
                    #
                  </span>
                  <span
                    className={`px-2.5 py-1 font-mono text-xs sm:text-sm font-black transition-colors ${
                      viewMode === 'percentage'
                        ? 'bg-primary text-deep-black'
                        : 'bg-deep-black text-white/60 hover:text-white'
                    }`}
                  >
                    %
                  </span>
                </button>
              </div>

              {/* Game Filter Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedGameId('all')}
                  className={`px-4 py-1.5 font-display font-black text-xs sm:text-sm uppercase tracking-wider border-2 border-deep-black transition-all cursor-pointer ${
                    selectedGameId === 'all'
                      ? 'bg-deep-black text-white shadow-brutal-sm'
                      : 'bg-white text-deep-black hover:bg-deep-black/10'
                  }`}
                >
                  ALL
                </button>
                {info.games.map(game => (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => setSelectedGameId(game.id)}
                    className={`px-4 py-1.5 font-display font-black text-xs sm:text-sm uppercase tracking-wider border-2 border-deep-black transition-all cursor-pointer ${
                      selectedGameId === game.id
                        ? 'bg-deep-black text-white shadow-brutal-sm'
                        : 'bg-white text-deep-black hover:bg-deep-black/10'
                    }`}
                  >
                    {game.name}
                  </button>
                ))}
              </div>

              {/* Ranked Rows */}
              <div className="border-t-2 border-deep-black divide-y-2 divide-deep-black">
                {sortedList.length === 0 ? (
                  <div className="py-8 text-center font-mono text-xs uppercase tracking-wider text-deep-black/70">
                    NO PLAYERS IN THIS CIRCLE YET.
                  </div>
                ) : (
                  sortedList.map((player, index) => (
                    <div
                      key={player.user_id}
                      className="flex items-center justify-between py-4 px-2 gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-7 h-7 flex items-center justify-center font-mono text-xs font-black border-2 border-deep-black shrink-0 ${
                            index === 0
                              ? 'bg-deep-black text-primary'
                              : 'bg-white text-deep-black'
                          }`}
                        >
                          {index + 1}
                        </span>
                        <PlayerAvatar
                          displayName={player.display_name}
                          avatarUrl={player.avatar_url}
                          size="sm"
                          className="shrink-0"
                        />
                        <span className="font-display font-black text-lg sm:text-xl uppercase tracking-tight text-deep-black truncate">
                          {player.display_name}
                        </span>
                        {(player.fifers || 0) > 0 && (
                          <span
                            title={`${player.fifers} Fifer${player.fifers === 1 ? '' : 's'} (5+ wins in a session)`}
                            className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 bg-primary text-deep-black border-2 border-deep-black font-mono text-[10px] font-black shadow-brutal-sm"
                          >
                            <Flame className="w-3 h-3 fill-deep-black" />
                            <span>{player.fifers}</span>
                          </span>
                        )}
                      </div>

                      <div className="font-display font-black text-xl sm:text-2xl tabular-nums text-deep-black shrink-0">
                        {viewMode === 'wins'
                          ? player.total_wins
                          : formatPercent(Number(player.win_rate))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <p className="text-center font-mono text-[10px] uppercase tracking-widest text-deep-black/70">
              READ-ONLY PUBLIC LEADERBOARD • {info.total_matches} MATCHES RECORDED
            </p>
          </>
        )}
      </main>
    </div>
  );
};
