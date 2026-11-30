import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  CheckSquare, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  ArrowRight,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../lib/utils';

export const ApprovalCenterScreen: React.FC = () => {
  const { user } = useAuth();
  const { sessions, castVote } = useGroup();
  const [filter, setFilter] = useState<'awaiting_me' | 'all_pending'>('awaiting_me');
  const [votingId, setVotingId] = useState<string | null>(null);

  const pendingSessions = sessions.filter(s => s.status === 'pending');

  // Filter for sessions where the current user is an eligible voter who hasn't voted yet
  const sessionsAwaitingMyVote = pendingSessions.filter(s => {
    if (!user) return false;
    // Submitter cannot vote
    if (s.created_by === user.id) return false;
    // Must be participant
    const isParticipant = (s.results || []).some(r => r.user_id === user.id);
    if (!isParticipant) return false;
    // Has not voted yet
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
    <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
          <CheckSquare className="w-6 h-6 text-primary" />
          Approval Center
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Review pending session submissions and cast your peer approval vote. Wins are only counted once approved by a strict majority (&gt;50%) of participants.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 p-1 bg-surface-100 rounded-xl border border-card-border w-fit text-xs font-semibold">
        <button
          onClick={() => setFilter('awaiting_me')}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 ${
            filter === 'awaiting_me'
              ? 'bg-primary text-white shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <span>Awaiting My Vote</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-card border border-white/10 font-bold">
            {sessionsAwaitingMyVote.length}
          </span>
        </button>

        <button
          onClick={() => setFilter('all_pending')}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 ${
            filter === 'all_pending'
              ? 'bg-primary text-white shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <span>All Pending Sessions</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-card border border-white/10 font-bold">
            {pendingSessions.length}
          </span>
        </button>
      </div>

      {/* Session Cards List */}
      <div className="space-y-4">
        {displayedSessions.length === 0 ? (
          <div className="bg-card border border-card-border p-10 rounded-2xl text-center space-y-3">
            <ShieldCheck className="w-12 h-12 text-emerald-400 mx-auto" />
            <h3 className="text-base font-bold text-white">All Caught Up!</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {filter === 'awaiting_me'
                ? 'You have no sessions currently awaiting your vote. Great job staying on top of approvals!'
                : 'There are currently no pending sessions in this group.'}
            </p>
          </div>
        ) : (
          displayedSessions.map((session) => {
            const participants = session.results || [];
            const eligibleVoters = participants.filter(p => p.user_id !== session.created_by);
            const votes = session.votes || [];
            const approvals = votes.filter(v => v.vote === 'approve');
            const rejections = votes.filter(v => v.vote === 'reject');
            const threshold = Math.floor(eligibleVoters.length / 2) + 1;

            const isSubmitter = user?.id === session.created_by;
            const isParticipant = participants.some(p => p.user_id === user?.id);
            const myVote = votes.find(v => v.user_id === user?.id);
            const canVote = isParticipant && !isSubmitter && !myVote;

            return (
              <div
                key={session.id}
                className="bg-card border border-card-border rounded-2xl p-5 shadow-lg space-y-4 hover:border-primary/30 transition-all"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-card-border/60">
                  <div>
                    <span className="text-base font-bold text-white">
                      Session Date: {formatDate(session.session_date)}
                    </span>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Submitted by <strong className="text-slate-300">{session.creator?.display_name || 'Member'}</strong> • {session.total_matches} total matches
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold px-2.5 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-full flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      Pending Approval
                    </span>
                  </div>
                </div>

                {/* Participants and Wins Grid */}
                <div className="bg-surface-100/50 p-3.5 rounded-xl border border-card-border">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Submitted Results:
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {participants.map(p => (
                      <div key={p.user_id} className="bg-surface-200 p-2 rounded-lg flex items-center justify-between">
                        <span className="text-xs text-slate-300 truncate max-w-[90px]">
                          {p.profile?.display_name || 'Player'}
                        </span>
                        <span className="text-xs font-black text-white">{p.wins} wins</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Vote Progress Status */}
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-4">
                    <span className="text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {approvals.length} / {threshold} needed
                    </span>
                    <span className="text-red-400 font-semibold flex items-center gap-1">
                      <XCircle className="w-3.5 h-3.5" /> {rejections.length} rejections
                    </span>
                    <span className="text-slate-400">
                      {eligibleVoters.length - votes.length} waiting
                    </span>
                  </div>

                  <Link
                    to={`/session/${session.id}`}
                    className="text-primary hover:text-primary-light font-bold flex items-center gap-1"
                  >
                    View Full Details <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                {/* Actions */}
                <div className="pt-2 flex items-center justify-end gap-2 border-t border-card-border/60">
                  {canVote ? (
                    <>
                      <button
                        onClick={() => handleQuickVote(session.id, 'reject')}
                        disabled={votingId === session.id}
                        className="px-3.5 py-2 bg-surface-100 hover:bg-red-500/20 text-slate-300 hover:text-red-400 text-xs font-semibold rounded-xl border border-card-border transition"
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => handleQuickVote(session.id, 'approve')}
                        disabled={votingId === session.id}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                    </>
                  ) : myVote ? (
                    <span className="text-xs text-slate-400">
                      You already voted <strong className="text-white capitalize">{myVote.vote}</strong>.
                    </span>
                  ) : isSubmitter ? (
                    <span className="text-xs text-slate-500 italic">
                      You submitted this session. Submitter cannot approve own submission.
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500 italic">
                      Not a participant in this session.
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
