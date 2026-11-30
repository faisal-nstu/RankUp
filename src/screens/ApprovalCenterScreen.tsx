import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  CheckSquare, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  ArrowRight,
  ShieldCheck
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
    <div className="space-y-4 animate-fadeIn max-w-md mx-auto">
      <div>
        <h1 className="text-2xl font-black text-black uppercase tracking-tight flex items-center gap-2">
          <CheckSquare className="w-6 h-6 text-black" />
          Approval Center
        </h1>
        <p className="text-xs font-semibold text-black/70 mt-0.5">
          Peer review session submissions. Wins require a strict majority (&gt;50%) of participants.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 p-1 bg-black/10 rounded-2xl border border-black/15 text-xs font-black">
        <button
          onClick={() => setFilter('awaiting_me')}
          className={`flex-1 py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
            filter === 'awaiting_me'
              ? 'bg-black text-white shadow-md'
              : 'text-black/60 hover:text-black'
          }`}
        >
          <span>Awaiting My Vote</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white text-black font-black">
            {sessionsAwaitingMyVote.length}
          </span>
        </button>

        <button
          onClick={() => setFilter('all_pending')}
          className={`flex-1 py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
            filter === 'all_pending'
              ? 'bg-black text-white shadow-md'
              : 'text-black/60 hover:text-black'
          }`}
        >
          <span>All Pending</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white text-black font-black">
            {pendingSessions.length}
          </span>
        </button>
      </div>

      {/* Session Cards List */}
      <div className="space-y-3">
        {displayedSessions.length === 0 ? (
          <div className="bg-black text-white p-8 rounded-[28px] text-center space-y-2 border-2 border-black shadow-2xl">
            <ShieldCheck className="w-10 h-10 text-white mx-auto" />
            <h3 className="text-base font-black uppercase">All Caught Up!</h3>
            <p className="text-xs text-white/70">
              {filter === 'awaiting_me'
                ? 'No sessions currently awaiting your vote.'
                : 'No pending sessions in this group.'}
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
                className="bg-black text-white rounded-[28px] p-5 shadow-2xl space-y-3.5 border-2 border-black"
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/15">
                  <div>
                    <span className="text-base font-black text-white">
                      {formatDate(session.session_date)}
                    </span>
                    <p className="text-[11px] text-white/60 mt-0.5">
                      By <strong>{session.creator?.display_name || 'Member'}</strong> • {session.total_matches} matches
                    </p>
                  </div>

                  <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-yellow-400 text-black rounded-full">
                    Pending
                  </span>
                </div>

                {/* Participants and Wins */}
                <div className="bg-white/10 p-3 rounded-2xl space-y-1">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {participants.map(p => (
                      <div key={p.user_id} className="flex justify-between">
                        <span className="text-white/80 truncate max-w-[90px]">{p.profile?.display_name || 'Player'}:</span>
                        <span className="font-black text-white">{p.wins}w</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Vote Progress */}
                <div className="flex items-center justify-between text-xs text-white/70">
                  <div className="flex items-center gap-3 font-bold">
                    <span className="text-white">✓ {approvals.length} / {threshold} needed</span>
                    <span className="text-white/50">✗ {rejections.length}</span>
                  </div>

                  <Link
                    to={`/session/${session.id}`}
                    className="text-white font-black hover:underline flex items-center gap-1"
                  >
                    Details <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                {/* Vote Actions */}
                {canVote && (
                  <div className="pt-2 flex gap-2 border-t border-white/15">
                    <button
                      onClick={() => handleQuickVote(session.id, 'reject')}
                      disabled={votingId === session.id}
                      className="flex-1 py-2.5 bg-white/20 hover:bg-white/30 text-white text-xs font-bold rounded-xl transition"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleQuickVote(session.id, 'approve')}
                      disabled={votingId === session.id}
                      className="flex-1 py-2.5 bg-white text-black hover:bg-white/90 text-xs font-black rounded-xl transition"
                    >
                      Approve
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
