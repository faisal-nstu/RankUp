import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, CheckSquare, Clock, Share2, Check, Image as ImageIcon, Link2, Flame } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { StatCard } from '../components/ui/StatCard';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { PlayerAvatar } from '../components/ui/PlayerAvatar';
import { formatDate } from '../lib/utils';
import { renderLeaderboardCardImage, shareOrDownloadCard } from '../lib/shareCard';

export const EditorialDashboardScreen: React.FC = () => {
  const { user } = useAuth();
  const { themeOption } = useTheme();
  const {
    activeCircle,
    games,
    sessions,
    getLeaderboard,
    myPendingVoteCount,
    pendingSessionsCount,
  } = useGroup();

  const [selectedGameId, setSelectedGameId] = useState<string | 'all'>('all');
  const [viewMode, setViewMode] = useState<'wins' | 'percentage'>('wins');
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [sharingImage, setSharingImage] = useState(false);

  const handleCopyPublicLink = () => {
    if (!activeCircle) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}#/share/${activeCircle.id}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedShare(true);
    setShareMenuOpen(false);
    setTimeout(() => setCopiedShare(false), 2000);
  };

  const currentLeaderboard = getLeaderboard(selectedGameId);

  const sortedList = [...currentLeaderboard].sort((a, b) => {
    if (viewMode === 'wins') {
      if (b.total_wins !== a.total_wins) return b.total_wins - a.total_wins;
      return a.display_name.localeCompare(b.display_name);
    } else {
      if (b.win_rate !== a.win_rate) return b.win_rate - a.win_rate;
      return b.total_wins - a.total_wins;
    }
  });

  const approvedSessions = sessions.filter(
    s => s.status === 'approved' && (selectedGameId === 'all' || s.game_id === selectedGameId)
  );
  const totalApprovedSessions = approvedSessions.length;
  const totalMatchesRecorded = approvedSessions.reduce((acc, s) => acc + s.total_matches, 0);
  const recentSessions = sessions
    .filter(s => selectedGameId === 'all' || s.game_id === selectedGameId)
    .slice(0, 3);

  const handleShareImageCard = async () => {
    setSharingImage(true);
    try {
      const gameLabel =
        selectedGameId === 'all'
          ? 'ALL GAMES'
          : games.find(g => g.id === selectedGameId)?.name || 'GAME';
      const blob = await renderLeaderboardCardImage({
        circleName: activeCircle?.name || 'RANKUP',
        gameLabel,
        viewMode,
        entries: sortedList,
        totalSessions: totalApprovedSessions,
        totalMatches: totalMatchesRecorded,
        theme: themeOption,
      });
      await shareOrDownloadCard(
        blob,
        `rankup-${(activeCircle?.name || 'leaderboard').toLowerCase()}.png`,
        `${activeCircle?.name || 'RankUp'} Leaderboard`
      );
      setShareMenuOpen(false);
    } finally {
      setSharingImage(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn max-w-2xl mx-auto">
      {/* Alert Banner: Pending Votes */}
      {myPendingVoteCount > 0 && (
        <div className="border-4 border-deep-black bg-deep-black text-white p-4 shadow-brutal flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary text-deep-black flex items-center justify-center font-black shrink-0">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display font-black text-sm uppercase tracking-wide text-primary">
                {myPendingVoteCount} SESSION{myPendingVoteCount > 1 ? 'S' : ''} AWAITING YOUR VOTE
              </p>
              <p className="font-mono text-[11px] text-white/70 uppercase">
                Approve or reject to update leaderboard.
              </p>
            </div>
          </div>
          <Link to="/approvals" className="shrink-0">
            <SecondaryButton className="bg-primary text-deep-black border-primary hover:bg-white hover:text-deep-black w-full sm:w-auto">
              VOTE NOW →
            </SecondaryButton>
          </Link>
        </div>
      )}

      {/* Main Leaderboard Box (matching wireframe) */}
      <section className="border-4 border-deep-black bg-transparent p-5 sm:p-6 shadow-brutal-lg space-y-5">
        {/* Top Row: LEADERBOARD title + Share & # / % Toggle at top right */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-black text-xl sm:text-3xl uppercase tracking-tighter text-deep-black">
            LEADERBOARD
          </h2>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={() => setShareMenuOpen(prev => !prev)}
              aria-label="Share leaderboard"
              title="Share leaderboard as image or public link"
              className="h-9 px-2.5 border-2 border-deep-black bg-warm-cream hover:bg-deep-black hover:text-primary text-deep-black font-mono text-xs font-black uppercase tracking-wider shadow-brutal-sm cursor-pointer transition inline-flex items-center gap-1.5"
            >
              {copiedShare ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copiedShare ? 'COPIED' : 'SHARE'}</span>
            </button>

            {shareMenuOpen && (
              <div className="absolute right-0 top-11 z-30 w-52 border-2 border-deep-black bg-warm-cream shadow-brutal-lg divide-y-2 divide-deep-black">
                <button
                  type="button"
                  disabled={sharingImage}
                  onClick={handleShareImageCard}
                  className="w-full px-3 py-2.5 text-left font-mono text-xs font-black uppercase text-deep-black hover:bg-primary flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{sharingImage ? 'GENERATING...' : 'SHARE AS IMAGE'}</span>
                </button>
                {activeCircle && (
                  <button
                    type="button"
                    onClick={handleCopyPublicLink}
                    className="w-full px-3 py-2.5 text-left font-mono text-xs font-black uppercase text-deep-black hover:bg-primary flex items-center gap-2 cursor-pointer"
                  >
                    <Link2 className="w-3.5 h-3.5 shrink-0" />
                    <span>COPY PUBLIC LINK</span>
                  </button>
                )}
              </div>
            )}

            {/* Obvious # / % Segmented Toggle */}
            <button
              type="button"
              onClick={() => setViewMode(prev => (prev === 'wins' ? 'percentage' : 'wins'))}
              aria-label="Toggle between win count (#) and win percentage (%)"
              title="Click to toggle between # wins and % win rate"
              className="h-9 flex items-center border-2 border-deep-black bg-deep-black p-0.5 shadow-brutal-sm cursor-pointer select-none active:translate-y-0.5 transition-all"
            >
              <span
                className={`h-full flex items-center px-2.5 font-mono text-xs sm:text-sm font-black transition-colors ${
                  viewMode === 'wins'
                    ? 'bg-primary text-deep-black'
                    : 'bg-deep-black text-white/60 hover:text-white'
                }`}
              >
                #
              </span>
              <span
                className={`h-full flex items-center px-2.5 font-mono text-xs sm:text-sm font-black transition-colors ${
                  viewMode === 'percentage'
                    ? 'bg-primary text-deep-black'
                    : 'bg-deep-black text-white/60 hover:text-white'
                }`}
              >
                %
              </span>
            </button>
          </div>
        </div>

        {/* Game / League Selection Boxes: ALL + each game */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedGameId('all')}
            className={`px-4 py-1.5 font-display font-black text-xs sm:text-sm uppercase tracking-wider border-2 border-deep-black transition-all cursor-pointer ${
              selectedGameId === 'all'
                ? 'bg-deep-black text-white shadow-brutal-sm'
                : 'bg-transparent text-deep-black hover:bg-deep-black/10'
            }`}
          >
            ALL
          </button>

          {games.map(game => {
            const isSelected = selectedGameId === game.id;
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => setSelectedGameId(game.id)}
                className={`px-4 py-1.5 font-display font-black text-xs sm:text-sm uppercase tracking-wider border-2 border-deep-black transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-deep-black text-white shadow-brutal-sm'
                    : 'bg-transparent text-deep-black hover:bg-deep-black/10'
                }`}
              >
                {game.name}
              </button>
            );
          })}
        </div>

        {/* Clean Horizontal Divider + Name Left / Number Right Rows */}
        <div className="border-t-2 border-deep-black divide-y-2 divide-deep-black">
          {sortedList.length === 0 ? (
            <div className="py-8 text-center font-mono text-xs uppercase tracking-wider text-deep-black/70">
              NO PLAYERS REGISTERED YET.
            </div>
          ) : (
            sortedList.map(player => {
              const isCurrentUser = player.user_id === user?.id;
              return (
                <Link
                  key={player.user_id}
                  to={`/player/${player.user_id}`}
                  className="flex items-center justify-between py-4 px-2 hover:bg-deep-black/10 transition-colors group"
                >
                  {/* Left: Avatar + Player Name + Fifer Badge */}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PlayerAvatar
                      displayName={player.display_name}
                      avatarUrl={player.avatar_url}
                      size="sm"
                      className="shrink-0"
                    />
                    <span className="font-display font-black text-lg sm:text-xl uppercase tracking-tight text-deep-black group-hover:underline truncate">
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
                    {isCurrentUser && (
                      <span className="font-mono text-[9px] font-black uppercase px-1.5 py-0.5 bg-deep-black text-primary">
                        YOU
                      </span>
                    )}
                  </div>

                  {/* Right: Win Count (#) or Win Percentage (%) */}
                  <span className="font-mono font-black text-xl sm:text-2xl text-deep-black tracking-tight shrink-0 pl-4">
                    {viewMode === 'wins'
                      ? player.total_wins
                      : `${player.win_rate.toFixed(1)}%`}
                  </span>
                </Link>
              );
            })
          )}
        </div>
      </section>

      {/* Prominent Action Button: RECORD SESSION */}
      <Link to="/record" className="block">
        <PrimaryButton variant="black" className="py-5 text-base sm:text-lg">
          <PlusCircle className="w-6 h-6 text-primary" />
          <span>RECORD NEW SESSION</span>
        </PrimaryButton>
      </Link>

      {/* Compact League Statistics */}
      <div className="grid grid-cols-3 gap-3">
        <StatCard
          label="SESSIONS"
          value={totalApprovedSessions}
          subtext="APPROVED"
          highlight
        />
        <StatCard
          label="MATCHES"
          value={totalMatchesRecorded}
          subtext="RECORDED"
        />
        <StatCard
          label="PENDING"
          value={pendingSessionsCount}
          subtext="AWAITING VOTES"
        />
      </div>

      {/* Recent Sessions Brief */}
      {recentSessions.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-black text-base uppercase tracking-tight flex items-center gap-2">
              <Clock className="w-4 h-4" /> RECENT SESSIONS
            </h3>
            <Link
              to="/history"
              className="font-mono text-xs font-black uppercase underline hover:text-black tracking-wider"
            >
              VIEW ALL ({sessions.length}) →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {recentSessions.map(session => {
              const gameName = games.find(g => g.id === session.game_id)?.name || 'GAME';
              return (
                <Link
                  key={session.id}
                  to={`/session/${session.id}`}
                  className="p-4 border-2 border-deep-black bg-warm-cream hover:bg-white shadow-brutal transition-all block group"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-[10px] font-black uppercase px-1.5 py-0.5 bg-deep-black text-primary">
                      {gameName}
                    </span>
                    <span
                      className={`font-mono text-[9px] font-black uppercase px-2 py-0.5 border border-deep-black ${
                        session.status === 'approved'
                          ? 'bg-status-approved text-white'
                          : session.status === 'pending'
                          ? 'bg-primary text-deep-black'
                          : 'bg-status-rejected text-white'
                      }`}
                    >
                      {session.status}
                    </span>
                  </div>

                  <p className="font-display font-black text-sm uppercase">
                    {formatDate(session.session_date)}
                  </p>
                  <p className="font-mono text-[10px] text-deep-black/70 uppercase">
                    {session.total_matches} MATCHES
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
