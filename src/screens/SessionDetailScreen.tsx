import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Users, 
  Vote, 
  AlertCircle,
  ChevronLeft
} from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../lib/utils';

export const SessionDetailScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { sessions, castVote } = useGroup();

  const session = sessions.find(s => s.id === id);
  const [isVoting, setIsVoting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!session) {
    return (
      <div className="text-center py-12 max-w-sm mx-auto bg-black text-white p-6 rounded-3xl">
        <AlertCircle className="w-10 h-10 text-white/50 mx-auto mb-2" />
        <h2 className="text-lg font-black uppercase">Session Not Found</h2>
        <Link to="/" className="mt-4 px-4 py-2 bg-white text-black font-black rounded-xl text-xs inline-block">
          Return to Rankings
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
  const votesRemaining = Math.max(0, totalEligibleCount - (approvals.length + rejections.length));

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

  return (
    <div className="max-w-md mx-auto space-y-4 animate-fadeIn">
      <Link to="/approvals" className="inline-flex items-center gap-1.5 text-xs font-black text-black uppercase tracking-wider mb-1">
        <ChevronLeft className="w-4 h-4" /> Back to Approvals
      </Link>

      <div className="bg-black text-white rounded-[28px] p-5 shadow-2xl space-y-4 border-2 border-black">
        <div className="flex items-center justify-between pb-3 border-b border-white/15">
          <div>
            <h1 className="text-lg font-black uppercase tracking-tight">
              {formatDate(session.session_date)}
            </h1>
            <p className="text-xs text-white/60">
              Submitted by <strong>{session.creator?.display_name || 'Member'}</strong>
            </p>
          </div>

          <span
            className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full ${
              session.status === 'approved'
                ? 'bg-emerald-400 text-black'
                : session.status === 'pending'
                ? 'bg-yellow-400 text-black'
                : 'bg-red-500 text-white'
            }`}
          >
            {session.status}
          </span>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-500/20 text-red-200 text-xs rounded-xl">
            {errorMsg}
          </div>
        )}

        {/* Results */}
        <div className="space-y-2">
          <p className="text-[11px] font-black uppercase tracking-wider text-white/70">
            Participant Wins ({session.total_matches} total matches)
          </p>
          <div className="space-y-1.5 bg-white/10 p-3.5 rounded-2xl">
            {participants.map(res => (
              <div key={res.user_id} className="flex justify-between items-center text-sm">
                <span className="font-bold text-white">
                  {res.profile?.display_name || 'Player'}
                  {res.user_id === session.created_by && ' (Submitter)'}
                </span>
                <span className="font-black text-base">{res.wins} wins</span>
              </div>
            ))}
          </div>
        </div>

        {/* Vote Breakdown */}
        <div className="space-y-2 pt-2 border-t border-white/15">
          <div className="flex justify-between text-xs font-bold text-white/70">
            <span>Approvals: <strong className="text-white">{approvals.length}</strong> / {thresholdNeeded} needed</span>
            <span>Rejections: <strong className="text-white">{rejections.length}</strong></span>
          </div>

          {/* Voting Action */}
          {session.status === 'pending' && (
            <div className="pt-2">
              {isEligibleToVote ? (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleVote('reject')}
                    disabled={isVoting}
                    className="flex-1 py-3 bg-white/20 hover:bg-white/30 text-white font-bold rounded-xl text-xs transition"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleVote('approve')}
                    disabled={isVoting}
                    className="flex-1 py-3 bg-white text-black hover:bg-white/90 font-black rounded-xl text-xs transition"
                  >
                    Approve
                  </button>
                </div>
              ) : isSubmitter ? (
                <p className="text-xs text-white/60 text-center italic">
                  Submitter cannot approve their own submission.
                </p>
              ) : !isParticipant ? (
                <p className="text-xs text-white/60 text-center italic">
                  Only participants in this match can vote.
                </p>
              ) : myVote ? (
                <p className="text-xs text-white/80 text-center font-bold">
                  You voted: <span className="uppercase text-yellow-400">{myVote.vote}</span>
                </p>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
