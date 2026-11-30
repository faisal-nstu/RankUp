import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, ArrowRight } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { formatDate } from '../lib/utils';

export const ApprovalCenterScreen: React.FC = () => {
  const { user } = useAuth();
  const { sessions, castVote } = useGroup();
  const { theme } = useTheme();
  const isYellow = theme === 'black-yellow';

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
    <div className="space-y-4 animate-fadeIn max-w-md mx-auto font-mono">
      <div>
        <p className={`text-[10px] font-black uppercase font-mono tracking-widest ${isYellow ? 'text-black/60' : 'text-white/60'}`}>
          PEER VERIFICATION
        </p>
        <h1 className={`text-3xl font-black uppercase tracking-tighter ${isYellow ? 'text-black' : 'text-white'}`}>
          APPROVALS
        </h1>
      </div>

      {/* Filter Tabs */}
      <div className={`flex border-2 p-1 gap-1 rounded-none ${
        isYellow ? 'border-black bg-black/10' : 'border-white bg-white/10'
      }`}>
        <button
          onClick={() => setFilter('awaiting_me')}
          className={`flex-1 py-2 text-xs font-black uppercase tracking-wider rounded-none transition-all ${
            filter === 'awaiting_me'
              ? (isYellow ? 'bg-black text-white' : 'bg-white text-black')
              : 'opacity-60 hover:opacity-100'
          }`}
        >
          AWAITING ME ({sessionsAwaitingMyVote.length})
        </button>

        <button
          onClick={() => setFilter('all_pending')}
          className={`flex-1 py-2 text-xs font-black uppercase tracking-wider rounded-none transition-all ${
            filter === 'all_pending'
              ? (isYellow ? 'bg-black text-white' : 'bg-white text-black')
              : 'opacity-60 hover:opacity-100'
          }`}
        >
          ALL PENDING ({pendingSessions.length})
        </button>
      </div>

      {/* Session Cards */}
      <div className="space-y-3">
        {displayedSessions.length === 0 ? (
          <div className={`p-8 text-center border-2 rounded-none ${
            isYellow ? 'bg-black text-white border-black' : 'bg-white text-black border-white'
          }`}>
            <h3 className="text-base font-black uppercase">ALL CAUGHT UP</h3>
            <p className="text-xs opacity-70 mt-1">NO SESSIONS REQUIRING YOUR REVIEW.</p>
          </div>
        ) : (
          displayedSessions.map(session => {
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
                className={`p-5 rounded-none border-2 shadow-2xl space-y-3 ${
                  isYellow ? 'bg-black text-white border-black' : 'bg-white text-black border-white'
                }`}
              >
                <div className="flex items-center justify-between pb-2 border-b border-current/20">
                  <div>
                    <span className="text-base font-black uppercase">
                      {formatDate(session.session_date)}
                    </span>
                    <p className="text-[10px] opacity-60 uppercase">
                      BY {session.creator?.display_name || 'MEMBER'} • {session.total_matches} MATCHES
                    </p>
                  </div>

                  <span className={`text-[10px] font-black uppercase px-2 py-0.5 border ${
                    isYellow ? 'border-white text-white' : 'border-black text-black'
                  }`}>
                    PENDING
                  </span>
                </div>

                {/* Score breakdown */}
                <div className={`p-3 border space-y-1 text-xs ${
                  isYellow ? 'border-white/20 bg-white/5' : 'border-black/20 bg-black/5'
                }`}>
                  <div className="grid grid-cols-2 gap-2">
                    {participants.map(p => (
                      <div key={p.user_id} className="flex justify-between">
                        <span className="opacity-80 uppercase">{p.profile?.display_name || 'Player'}:</span>
                        <span className="font-black">{p.wins}W</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Status tally */}
                <div className="flex items-center justify-between text-xs font-bold pt-1">
                  <span>✓ {approvals.length} / {threshold} NEEDED</span>
                  <Link
                    to={`/session/${session.id}`}
                    className="underline font-black flex items-center gap-1"
                  >
                    DETAILS <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                {/* Voting Actions */}
                {canVote && (
                  <div className="pt-2 flex gap-2 border-t border-current/20">
                    <button
                      onClick={() => handleQuickVote(session.id, 'reject')}
                      disabled={votingId === session.id}
                      className={`flex-1 py-3 text-xs font-black uppercase border-2 transition active:scale-95 ${
                        isYellow ? 'border-white text-white hover:bg-white/10' : 'border-black text-black hover:bg-black/10'
                      }`}
                    >
                      REJECT
                    </button>
                    <button
                      onClick={() => handleQuickVote(session.id, 'approve')}
                      disabled={votingId === session.id}
                      className={`flex-1 py-3 text-xs font-black uppercase border-2 transition active:scale-95 ${
                        isYellow ? 'bg-white text-black border-white hover:bg-white/90' : 'bg-black text-white border-black hover:bg-black/90'
                      }`}
                    >
                      APPROVE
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
