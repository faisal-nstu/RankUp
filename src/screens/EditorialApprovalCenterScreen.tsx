import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../lib/utils';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SecondaryButton } from '../components/ui/SecondaryButton';

export const EditorialApprovalCenterScreen: React.FC = () => {
  const { user } = useAuth();
  const { sessions, castVote } = useGroup();

  const [filter, setFilter] = useState<'awaiting_me' | 'all_pending'>('awaiting_me');
  const [votingId, setVotingId] = useState<string | null>(null);

  const pendingSessions = sessions.filter(s => s.status === 'pending');

  const sessionsAwaitingMyVote = pendingSessions.filter(s => {
    if (!user) return false;
    if (s.created_by === user.id) return false;
    const isParticipant = (s.results || []).some(r => r.user_id === user.id);
    if (!isParticipant) return false;
    const hasVoted = (s.votes || []).some(v => v.user_id === user.id);
    return !hasVoted;
  });

  const displayedSessions = filter === 'awaiting_me' ? sessionsAwaitingMyVote : pendingSessions;

  const handleQuickVote = async (sessionId: string, vote: 'approve' | 'reject') => {
    setVotingId(sessionId);
    try {
      await castVote(sessionId, vote);
    } catch (err: any) {
      alert(err.message || 'Voting failed');
    } finally {
      setVotingId(null);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
      {/* Editorial Header */}
      <div className="border-b-4 border-deep-black pb-3">
        <p className="font-mono text-xs uppercase tracking-widest text-deep-black/60 font-bold">
          PEER GOVERNANCE & VOTING
        </p>
        <h1 className="font-display font-black text-4xl sm:text-5xl uppercase tracking-tighter text-deep-black">
          PENDING APPROVAL
        </h1>
        <p className="font-mono text-xs uppercase tracking-wider text-deep-black/80 mt-1">
          Review submitted game nights. More than 50% of participating peers must approve.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-4 border-deep-black bg-warm-cream shadow-brutal-sm p-1 gap-1">
        <button
          onClick={() => setFilter('awaiting_me')}
          className={`flex-1 py-3 font-display font-black text-xs sm:text-sm uppercase tracking-wider transition-all border-2 ${
            filter === 'awaiting_me'
              ? 'bg-deep-black text-primary border-deep-black shadow-sm'
              : 'border-transparent text-deep-black hover:bg-black/5'
          }`}
        >
          AWAITING MY VOTE ({sessionsAwaitingMyVote.length})
        </button>

        <button
          onClick={() => setFilter('all_pending')}
          className={`flex-1 py-3 font-display font-black text-xs sm:text-sm uppercase tracking-wider transition-all border-2 ${
            filter === 'all_pending'
              ? 'bg-deep-black text-primary border-deep-black shadow-sm'
              : 'border-transparent text-deep-black hover:bg-black/5'
          }`}
        >
          ALL PENDING ({pendingSessions.length})
        </button>
      </div>

      {/* Pending Sessions Cards */}
      <div className="space-y-4">
        {displayedSessions.length === 0 ? (
          <div className="border-4 border-deep-black bg-warm-cream p-12 text-center shadow-brutal space-y-2">
            <h3 className="font-display font-black text-xl uppercase tracking-tight">
              ALL CAUGHT UP
            </h3>
            <p className="font-mono text-xs uppercase tracking-wider text-deep-black/60">
              {filter === 'awaiting_me'
                ? 'NO PENDING SESSIONS REQUIRING YOUR VOTE AT THIS TIME.'
                : 'NO SESSIONS ARE CURRENTLY IN PENDING STATUS.'}
            </p>
          </div>
        ) : (
          displayedSessions.map(session => {
            const participants = session.results || [];
            const eligibleVoters = participants.filter(p => p.user_id !== session.created_by);
            const votes = session.votes || [];
            const approvals = votes.filter(v => v.vote === 'approve');
            const rejections = votes.filter(v => v.vote === 'reject');
            const threshold = Math.floor(eligibleVoters.length / 2) + 1;
            const remaining = Math.max(0, eligibleVoters.length - (approvals.length + rejections.length));

            const isSubmitter = user?.id === session.created_by;
            const isParticipant = participants.some(p => p.user_id === user?.id);
            const myVote = votes.find(v => v.user_id === user?.id);
            const canVote = isParticipant && !isSubmitter && !myVote;

            return (
              <div
                key={session.id}
                className="border-4 border-deep-black bg-warm-cream p-6 shadow-brutal-lg space-y-4 transition-all"
              >
                {/* Header Ticket Strip */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b-2 border-deep-black gap-2">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-widest text-deep-black/60 font-bold block">
                      SESSION RECORD DATE
                    </span>
                    <h2 className="font-display font-black text-2xl uppercase tracking-tight">
                      {formatDate(session.session_date)}
                    </h2>
                    <p className="font-mono text-xs text-deep-black/70 uppercase">
                      SUBMITTED BY <strong>{session.creator?.display_name || 'MEMBER'}</strong> • {session.total_matches} TOTAL MATCHES
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-black uppercase px-3 py-1 bg-primary text-deep-black border-2 border-deep-black shadow-brutal-sm">
                      STATUS: PENDING
                    </span>
                  </div>
                </div>

                {/* Score breakdown */}
                <div>
                  <p className="font-mono text-[11px] font-black uppercase tracking-wider text-deep-black/70 mb-2">
                    PARTICIPANT WINS BREAKDOWN:
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {participants.map(p => (
                      <div
                        key={p.user_id}
                        className="p-3 border-2 border-deep-black bg-white shadow-brutal-sm flex items-center justify-between"
                      >
                        <span className="font-display font-black text-xs uppercase truncate max-w-[90px]">
                          {p.profile?.display_name || 'Player'}
                        </span>
                        <span className="font-display font-black text-base text-deep-black">
                          {p.wins}W
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Progress Indicators */}
                <div className="p-3 border-2 border-deep-black bg-deep-black text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-xs">
                  <div className="flex items-center gap-4">
                    <span className="text-primary font-bold">
                      ✓ {approvals.length} / {threshold} APPROVALS NEEDED
                    </span>
                    <span className="text-status-rejected font-bold">
                      ✗ {rejections.length} REJECTIONS
                    </span>
                    <span className="text-white/60">
                      {remaining} VOTES REMAINING
                    </span>
                  </div>

                  <Link
                    to={`/session/${session.id}`}
                    className="text-primary font-black uppercase tracking-wider hover:underline flex items-center gap-1"
                  >
                    DETAILS & AUDIT <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {/* Actions */}
                {canVote ? (
                  <div className="pt-2 flex gap-3">
                    <button
                      onClick={() => handleQuickVote(session.id, 'reject')}
                      disabled={votingId === session.id}
                      className="flex-1 py-3.5 bg-status-rejected text-white font-display font-black text-xs uppercase tracking-wider border-2 border-deep-black shadow-brutal active:shadow-none transition cursor-pointer"
                    >
                      REJECT SESSION
                    </button>
                    <button
                      onClick={() => handleQuickVote(session.id, 'approve')}
                      disabled={votingId === session.id}
                      className="flex-1 py-3.5 bg-deep-black text-primary hover:bg-neutral-900 font-display font-black text-xs uppercase tracking-wider border-2 border-deep-black shadow-brutal active:shadow-none transition cursor-pointer"
                    >
                      APPROVE SESSION
                    </button>
                  </div>
                ) : myVote ? (
                  <p className="font-mono text-xs font-black uppercase tracking-wider text-deep-black/70 pt-1">
                    YOUR RECORDED VOTE: <span className="underline font-bold text-deep-black">{myVote.vote.toUpperCase()}</span>
                  </p>
                ) : isSubmitter ? (
                  <p className="font-mono text-xs text-deep-black/60 italic pt-1">
                    You submitted this session. Submitter cannot approve their own submission.
                  </p>
                ) : (
                  <p className="font-mono text-xs text-deep-black/60 italic pt-1">
                    Not a participant in this game night session.
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
