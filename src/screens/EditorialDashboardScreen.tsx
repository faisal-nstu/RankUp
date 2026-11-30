import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, ArrowRight, Trophy, Clock, CheckSquare } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { ChampionCard } from '../components/ui/ChampionCard';
import { LeaderboardRow } from '../components/ui/LeaderboardRow';
import { StatCard } from '../components/ui/StatCard';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { formatDate } from '../lib/utils';

export const EditorialDashboardScreen: React.FC = () => {
  const { user } = useAuth();
  const { activeGroup, leaderboard, sessions, myPendingVoteCount, pendingSessionsCount } = useGroup();
  
  const [viewMode, setViewMode] = useState<'wins' | 'percentage'>('wins');

  if (!activeGroup) {
    return (
      <div className="bg-warm-cream border-4 border-deep-black p-8 shadow-brutal-lg text-center max-w-md mx-auto mt-12 space-y-4">
        <h2 className="font-display font-black text-2xl uppercase tracking-tight text-deep-black">
          NO GROUP JOINED
        </h2>
        <p className="font-mono text-xs uppercase tracking-wider text-deep-black/70">
          Create or join an official UNO League group to access the all-time leaderboard.
        </p>
        <Link to="/members" className="block">
          <PrimaryButton>JOIN OR CREATE GROUP</PrimaryButton>
        </Link>
      </div>
    );
  }

  const approvedSessions = sessions.filter(s => s.status === 'approved');
  const totalApprovedSessions = approvedSessions.length;
  const totalMatchesRecorded = approvedSessions.reduce((acc, s) => acc + s.total_matches, 0);

  // Sorting
  const sortedList = [...leaderboard].sort((a, b) => {
    if (viewMode === 'wins') {
      return b.total_wins - a.total_wins;
    } else {
      return b.win_rate - a.win_rate;
    }
  });

  const champion = sortedList[0];
  const recentSessions = sessions.slice(0, 3);

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Alert Banner: Pending Votes */}
      {myPendingVoteCount > 0 && (
        <div className="border-4 border-deep-black bg-deep-black text-white p-4 shadow-brutal flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary text-deep-black flex items-center justify-center font-black">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display font-black text-sm uppercase tracking-wide text-primary">
                ACTION REQUIRED: {myPendingVoteCount} SESSION{myPendingVoteCount > 1 ? 'S' : ''} AWAITING YOUR VOTE
              </p>
              <p className="font-mono text-[11px] text-white/70 uppercase">
                Peer approval required to update cumulative win totals.
              </p>
            </div>
          </div>
          <Link to="/approvals" className="shrink-0">
            <SecondaryButton className="bg-primary text-deep-black border-primary hover:bg-white hover:text-deep-black w-full sm:w-auto">
              REVIEW NOW →
            </SecondaryButton>
          </Link>
        </div>
      )}

      {/* Top Champion Hero Section */}
      {champion && champion.total_wins > 0 ? (
        <ChampionCard champion={champion} totalMatches={totalMatchesRecorded} />
      ) : (
        <div className="border-4 border-deep-black bg-warm-cream p-6 shadow-brutal text-center font-display font-black">
          <h2 className="text-2xl uppercase tracking-tight">LEAGUE TABLE OPEN</h2>
          <p className="font-mono text-xs uppercase tracking-wider text-deep-black/70 mt-1">
            Log your first session and have peers approve it to crown the league champion!
          </p>
        </div>
      )}

      {/* League Statistics Blocks */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          label="APPROVED SESSIONS"
          value={totalApprovedSessions}
          subtext="ALL-TIME PLAYED"
          highlight
        />
        <StatCard
          label="TOTAL MATCHES"
          value={totalMatchesRecorded}
          subtext="APPROVED MATCHES"
        />
        <StatCard
          label="TOTAL WINS"
          value={leaderboard.reduce((a, b) => a + b.total_wins, 0)}
          subtext="RECORDED WINS"
        />
        <StatCard
          label="PENDING APPROVALS"
          value={pendingSessionsCount}
          subtext="AWAITING VOTES"
        />
      </div>

      {/* Main Leaderboard Section */}
      <section className="border-4 border-deep-black bg-warm-cream shadow-brutal-lg overflow-hidden">
        {/* Table Header Bar */}
        <div className="p-4 sm:p-5 border-b-4 border-deep-black bg-primary flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-deep-black" />
              <h2 className="font-display font-black text-2xl uppercase tracking-tighter text-deep-black">
                ALL-TIME LEADERBOARD
              </h2>
            </div>
            <p className="font-mono text-xs uppercase tracking-widest text-deep-black/70 mt-0.5">
              CUMULATIVE PEER-APPROVED WINS • {activeGroup.name}
            </p>
          </div>

          {/* Toggle View Mode Button */}
          <div className="flex items-center gap-2">
            <SecondaryButton
              onClick={() => setViewMode(prev => (prev === 'wins' ? 'percentage' : 'wins'))}
              className="bg-deep-black text-white hover:bg-neutral-900 border-deep-black shadow-brutal-sm"
            >
              {viewMode === 'wins' ? 'MODE: TOTAL WINS (TOGGLE %)' : 'MODE: WIN % (TOGGLE WINS)'}
            </SecondaryButton>
          </div>
        </div>

        {/* Table Rows */}
        <div className="divide-y-2 divide-deep-black">
          {sortedList.length === 0 ? (
            <div className="p-8 text-center font-mono text-xs uppercase tracking-wider text-deep-black/60">
              No approved records found.
            </div>
          ) : (
            sortedList.map((player, index) => (
              <LeaderboardRow
                key={player.user_id}
                entry={player}
                index={index}
                viewMode={viewMode}
                isCurrentUser={player.user_id === user?.id}
              />
            ))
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

      {/* Recent Sessions Brief */}
      {recentSessions.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-black text-lg uppercase tracking-tight flex items-center gap-2">
              <Clock className="w-4 h-4" /> RECENT SESSIONS
            </h3>
            <Link
              to="/history"
              className="font-mono text-xs font-black uppercase underline hover:text-black tracking-wider"
            >
              VIEW ALL ({sessions.length}) →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {recentSessions.map(session => (
              <Link
                key={session.id}
                to={`/session/${session.id}`}
                className="p-4 border-2 border-deep-black bg-warm-cream hover:bg-white shadow-brutal transition-all block group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-display font-black text-sm uppercase">
                    {formatDate(session.session_date)}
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

                <p className="font-mono text-[11px] text-deep-black/70 uppercase">
                  RECORDED BY {session.creator?.display_name || 'MEMBER'} • {session.total_matches} MATCHES
                </p>

                <div className="mt-3 pt-2 border-t border-deep-black/20 flex flex-wrap gap-1">
                  {(session.results || []).map(r => (
                    <span
                      key={r.user_id}
                      className="font-mono text-[10px] bg-deep-black text-white px-1.5 py-0.5"
                    >
                      {r.profile?.display_name}: <strong>{r.wins}w</strong>
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
