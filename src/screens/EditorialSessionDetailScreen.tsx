import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Image as ImageIcon, Flame } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { formatDate } from '../lib/utils';
import { renderSessionCardImage, shareOrDownloadCard } from '../lib/shareCard';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { PlayerAvatar } from '../components/ui/PlayerAvatar';

export const EditorialSessionDetailScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { themeOption } = useTheme();
  const { sessions, games, activeCircle, castVote } = useGroup();

  const session = sessions.find(s => s.id === id);
  const [isVoting, setIsVoting] = useState(false);
  const [sharingImage, setSharingImage] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!session) {
    return (
      <div className="border-4 border-deep-black bg-warm-cream p-12 text-center max-w-md mx-auto shadow-brutal space-y-3">
        <h2 className="font-display font-black text-2xl uppercase">SESSION NOT FOUND</h2>
        <Link to="/" className="inline-block">
          <SecondaryButton>RETURN TO LEADERBOARD</SecondaryButton>
        </Link>
      </div>
    );
  }

  const participants = session.results || [];
  const eligibleVoters = participants.filter(p => p.user_id !== session.created_by);
  const totalEligibleCount = eligibleVoters.length;

  const votes = session.votes || [];
  const approvals = votes.filter(v => v.vote === 'approve');
  const rejections = votes.filter(v => v.vote === 'reject');

  const isSubmitter = user?.id === session.created_by;
  const isParticipant = participants.some(p => p.user_id === user?.id);
  const isEligibleToVote = isParticipant && !isSubmitter && session.status === 'pending';
  const myVote = votes.find(v => v.user_id === user?.id);
  const thresholdNeeded = Math.floor(totalEligibleCount / 2) + 1;

  const handleVote = async (type: 'approve' | 'reject') => {
    setIsVoting(true);
    setErrorMsg(null);
    try {
      await castVote(session.id, type);
    } catch (err: any) {
      setErrorMsg(err.message || 'Voting failed');
    } finally {
      setIsVoting(false);
    }
  };

  const handleShareSessionCard = async () => {
    setSharingImage(true);
    try {
      const gameName =
        session.game?.name || games.find(g => g.id === session.game_id)?.name || 'GAME NIGHT';
      const blob = await renderSessionCardImage({
        circleName: activeCircle?.name || null,
        session,
        gameName,
        theme: themeOption,
      });
      await shareOrDownloadCard(
        blob,
        `rankup-session-${session.session_date}.png`,
        `${gameName} (${formatDate(session.session_date)})`
      );
    } finally {
      setSharingImage(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/approvals"
          className="inline-flex items-center gap-1.5 font-display font-black text-xs uppercase tracking-wider text-deep-black hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> BACK TO APPROVALS
        </Link>

        <button
          type="button"
          disabled={sharingImage}
          onClick={handleShareSessionCard}
          className="h-9 px-3 border-2 border-deep-black bg-warm-cream hover:bg-deep-black hover:text-primary text-deep-black font-mono text-xs font-black uppercase tracking-wider shadow-brutal-sm cursor-pointer transition inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>{sharingImage ? 'GENERATING...' : 'SHARE'}</span>
        </button>
      </div>

      <div className="border-4 border-deep-black bg-warm-cream p-6 sm:p-8 shadow-brutal-lg space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b-4 border-deep-black gap-2">
          <div>
            <span className="font-mono text-[10px] font-black uppercase tracking-widest text-deep-black/60">
              OFFICIAL MATCH DOSSIER
            </span>
            <h1 className="font-display font-black text-3xl sm:text-4xl uppercase tracking-tight">
              {formatDate(session.session_date)}
            </h1>
            <p className="font-mono text-xs uppercase text-deep-black/70">
              SUBMITTED BY {session.creator?.display_name || 'MEMBER'} • {session.total_matches} TOTAL MATCHES
            </p>
          </div>

          <span
            className={`font-mono text-xs font-black uppercase px-3 py-1 border-2 border-deep-black shadow-brutal-sm ${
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

        {errorMsg && (
          <div className="p-3 bg-deep-black text-white border-2 border-deep-black font-mono text-xs font-bold uppercase">
            ! {errorMsg}
          </div>
        )}

        {/* Results List */}
        <div className="space-y-3">
          <p className="font-mono text-xs font-black uppercase tracking-wider text-deep-black/70">
            RECORDED MATCH WINS BREAKDOWN
          </p>
          <div className="border-2 border-deep-black bg-white divide-y-2 divide-deep-black">
            {participants.map(res => (
              <div key={res.user_id} className="p-3.5 px-4 flex justify-between items-center gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <PlayerAvatar
                    displayName={res.profile?.display_name || 'Player'}
                    avatarUrl={res.profile?.avatar_url}
                    size="sm"
                    className="shrink-0"
                  />
                  <span className="font-display font-black text-sm uppercase truncate">
                    {res.profile?.display_name || 'Player'}
                    {res.user_id === session.created_by && ' (SUBMITTER)'}
                  </span>
                  {res.wins >= 5 && (
                    <span
                      title="Fifer (5+ wins in this session)"
                      className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 bg-primary text-deep-black border-2 border-deep-black font-mono text-[10px] font-black shadow-brutal-sm"
                    >
                      <Flame className="w-3 h-3 fill-deep-black" />
                      <span>FIFER</span>
                    </span>
                  )}
                </div>
                <span className="font-display font-black text-xl text-deep-black shrink-0">
                  {res.wins} <span className="font-mono text-xs opacity-60">WINS</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Progress & Voting Section */}
        <div className="border-2 border-deep-black bg-deep-black text-white p-5 space-y-4 shadow-brutal-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-mono gap-2">
            <span className="text-primary font-bold">
              ✓ {approvals.length} / {thresholdNeeded} APPROVALS REQUIRED
            </span>
            <span className="text-status-rejected font-bold">
              ✗ {rejections.length} REJECTIONS
            </span>
          </div>

          {session.status === 'pending' && (
            <div className="pt-2 border-t border-white/20">
              {isEligibleToVote ? (
                <div className="flex gap-3">
                  <button
                    onClick={() => handleVote('reject')}
                    disabled={isVoting}
                    className="flex-1 py-3 bg-status-rejected text-white font-display font-black text-xs uppercase border-2 border-white shadow-brutal active:shadow-none transition cursor-pointer"
                  >
                    REJECT SESSION
                  </button>
                  <button
                    onClick={() => handleVote('approve')}
                    disabled={isVoting}
                    className="flex-1 py-3 bg-primary text-deep-black font-display font-black text-xs uppercase border-2 border-white shadow-brutal active:shadow-none transition cursor-pointer"
                  >
                    APPROVE SESSION
                  </button>
                </div>
              ) : isSubmitter ? (
                <p className="font-mono text-xs text-white/70 italic text-center uppercase">
                  SUBMITTER CANNOT VOTE ON THEIR OWN SUBMISSION.
                </p>
              ) : !isParticipant ? (
                <p className="font-mono text-xs text-white/70 italic text-center uppercase">
                  ONLY PARTICIPANTS IN THIS GAME NIGHT CAN VOTE.
                </p>
              ) : myVote ? (
                <p className="font-mono text-xs text-center text-primary font-black uppercase">
                  YOUR VOTE HAS BEEN RECORDED: {myVote.vote.toUpperCase()}
                </p>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
