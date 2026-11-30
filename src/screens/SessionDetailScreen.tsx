import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Calendar, 
  User, 
  Users, 
  Vote, 
  AlertCircle,
  Edit3,
  Check,
  ChevronLeft
} from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../lib/utils';

export const SessionDetailScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { sessions, castVote, reviseSession, members } = useGroup();

  const session = sessions.find(s => s.id === id);

  const [isVoting, setIsVoting] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Edit / Revise State
  const [isEditing, setIsEditing] = useState(false);
  const [editDate, setEditDate] = useState(session?.session_date || '');
  const [editResults, setEditResults] = useState<{ userId: string; wins: number }[]>([]);

  if (!session) {
    return (
      <div className="text-center py-12 max-w-md mx-auto">
        <AlertCircle className="w-12 h-12 text-slate-500 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-white mb-2">Session Not Found</h2>
        <p className="text-slate-400 text-sm mb-6">The requested session could not be located.</p>
        <Link to="/history" className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-semibold">
          Return to History
        </Link>
      </div>
    );
  }

  // Voter eligibility evaluation:
  // "If the submitter participated in the session, exclude them from eligible voters.
  // If they did not participate, all participants are eligible voters."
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

  // Threshold rule: strictly > 50%
  const thresholdNeeded = Math.floor(totalEligibleCount / 2) + 1;

  const handleVote = async (type: 'approve' | 'reject') => {
    setIsVoting(true);
    setErrorMsg(null);
    try {
      await castVote(session.id, type, type === 'reject' ? rejectReason : undefined);
      setShowRejectModal(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'Voting failed');
    } finally {
      setIsVoting(false);
    }
  };

  const startEdit = () => {
    setEditDate(session.session_date);
    setEditResults(
      (session.results || []).map(r => ({ userId: r.user_id, wins: r.wins }))
    );
    setIsEditing(true);
  };

  const saveRevision = async () => {
    try {
      await reviseSession(session.id, editDate, editResults);
      setIsEditing(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update session');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
      {/* Back button */}
      <div>
        <Link to="/history" className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition mb-3">
          <ChevronLeft className="w-4 h-4" /> Back to Sessions
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-white flex items-center gap-3">
              <span>Session: {formatDate(session.session_date)}</span>
              <span
                className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                  session.status === 'approved'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : session.status === 'pending'
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    : 'bg-red-500/20 text-red-400 border border-red-500/30'
                }`}
              >
                {session.status}
              </span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Submitted by <strong>{session.creator?.display_name || 'Member'}</strong> on {new Date(session.submitted_at).toLocaleString()}
            </p>
          </div>

          {/* If Submitter and session is rejected or pending, can revise */}
          {isSubmitter && session.status !== 'approved' && !isEditing && (
            <button
              onClick={startEdit}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-surface-100 hover:bg-surface-200 border border-card-border rounded-xl text-xs font-semibold text-slate-200 transition"
            >
              <Edit3 className="w-3.5 h-3.5" /> Correct / Resubmit
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs">
          {errorMsg}
        </div>
      )}

      {/* If Session Rejected: Show rejection reason notice */}
      {session.status === 'rejected' && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-start gap-3">
          <XCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-bold text-red-300">Session Rejected by Participants</p>
            <p className="text-red-400 mt-1">
              {session.rejection_reason || 'This session did not receive sufficient approvals.'} Wins from this session are excluded from the leaderboard.
            </p>
            {isSubmitter && (
              <p className="text-slate-300 mt-2 font-medium">
                As the submitter, you can click "Correct / Resubmit" above to correct the numbers and request fresh approvals.
              </p>
            )}
          </div>
        </div>
      )}

      {/* If Edit Mode */}
      {isEditing ? (
        <div className="bg-card border border-card-border p-6 rounded-2xl space-y-4">
          <h2 className="text-base font-bold text-white">Revise Session Results</h2>
          <p className="text-xs text-amber-300">
            Modifying pending results will automatically invalidate all previous votes and require new approvals from participants.
          </p>

          <div>
            <label className="text-xs text-slate-400 block mb-1">Session Date</label>
            <input
              type="date"
              value={editDate}
              onChange={(e) => setEditDate(e.target.value)}
              className="bg-surface-100 border border-card-border rounded-lg px-3 py-2 text-white text-sm"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs text-slate-400 block">Participants & Wins</label>
            {editResults.map((r, i) => {
              const prof = members.find(m => m.user_id === r.userId)?.profile;
              return (
                <div key={r.userId} className="flex items-center justify-between p-2.5 bg-surface-100 rounded-lg">
                  <span className="text-sm font-medium text-slate-200">{prof?.display_name || 'Member'}</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      value={r.wins}
                      onChange={(e) => {
                        const copy = [...editResults];
                        copy[i].wins = Math.max(0, parseInt(e.target.value) || 0);
                        setEditResults(copy);
                      }}
                      className="w-16 bg-surface-200 border border-card-border rounded px-2 py-1 text-center text-sm font-bold text-white"
                    />
                    <span className="text-xs text-slate-400">wins</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex gap-2 pt-2">
            <button
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 bg-surface-100 rounded-xl text-xs font-semibold text-slate-300"
            >
              Cancel
            </button>
            <button
              onClick={saveRevision}
              className="px-4 py-2 bg-primary hover:bg-primary-hover rounded-xl text-xs font-bold text-white"
            >
              Save & Reset Votes
            </button>
          </div>
        </div>
      ) : (
        /* Results Table */
        <div className="bg-card border border-card-border rounded-2xl overflow-hidden shadow-xl">
          <div className="p-4 border-b border-card-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-bold text-white">Participants & Match Wins</h2>
            </div>
            <span className="text-xs font-bold text-purple-400">
              Total Matches: {session.total_matches}
            </span>
          </div>

          <div className="divide-y divide-card-border">
            {participants.map((res) => {
              const isWinner = res.wins === Math.max(...participants.map(p => p.wins));
              return (
                <div key={res.user_id} className="p-4 flex items-center justify-between hover:bg-surface-100/30 transition">
                  <div className="flex items-center gap-3">
                    <img
                      src={res.profile?.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${res.user_id}`}
                      alt={res.profile?.display_name}
                      className="w-9 h-9 rounded-xl bg-surface-200 border border-card-border"
                    />
                    <div>
                      <span className="text-sm font-bold text-white">
                        {res.profile?.display_name || 'Player'}
                      </span>
                      {res.user_id === session.created_by && (
                        <span className="ml-2 text-[10px] font-semibold text-slate-400 bg-surface-200 px-1.5 py-0.5 rounded">
                          Submitter
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {isWinner && res.wins > 0 && (
                      <span className="text-[10px] font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full uppercase">
                        Winner
                      </span>
                    )}
                    <span className="text-base font-black text-white">{res.wins} <span className="text-xs font-normal text-slate-400">wins</span></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Approval Voting Progress & Breakdown */}
      <div className="bg-card border border-card-border p-6 rounded-2xl shadow-xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Vote className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-white">Peer Approval Workflow</h2>
          </div>
          <span className="text-xs text-slate-400">
            Rule: &gt; 50% majority of eligible voters ({thresholdNeeded} approvals needed)
          </span>
        </div>

        {/* Voting Progress Counters */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
            <p className="text-xs font-medium text-emerald-400">Approvals</p>
            <p className="text-2xl font-black text-emerald-400 mt-0.5">{approvals.length}</p>
          </div>
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl">
            <p className="text-xs font-medium text-red-400">Rejections</p>
            <p className="text-2xl font-black text-red-400 mt-0.5">{rejections.length}</p>
          </div>
          <div className="p-3 bg-surface-100 border border-card-border rounded-xl">
            <p className="text-xs font-medium text-slate-400">Votes Remaining</p>
            <p className="text-2xl font-black text-slate-200 mt-0.5">{votesRemaining}</p>
          </div>
        </div>

        {/* Eligible Voter List & Their Decision */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Eligible Voter Status ({totalEligibleCount} total)
          </p>
          {totalEligibleCount === 0 ? (
            <p className="text-xs text-slate-500 italic py-2">
              No eligible voters (submitter was the only participant). Session remains pending.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {eligibleVoters.map((ev) => {
                const voterVote = votes.find(v => v.user_id === ev.user_id);
                return (
                  <div
                    key={ev.user_id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-surface-100/60 border border-card-border"
                  >
                    <div className="flex items-center gap-2">
                      <img
                        src={ev.profile?.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${ev.user_id}`}
                        alt={ev.profile?.display_name}
                        className="w-6 h-6 rounded-full bg-surface-200"
                      />
                      <span className="text-xs font-medium text-slate-200">
                        {ev.profile?.display_name} {ev.user_id === user?.id ? '(You)' : ''}
                      </span>
                    </div>

                    {voterVote ? (
                      voterVote.vote === 'approve' ? (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-red-400 bg-red-500/10 px-2 py-0.5 rounded">
                          <XCircle className="w-3.5 h-3.5" /> Rejected
                        </span>
                      )
                    ) : (
                      <span className="flex items-center gap-1 text-[11px] font-medium text-amber-400/80 bg-amber-500/10 px-2 py-0.5 rounded">
                        <Clock className="w-3 h-3" /> Awaiting
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Voting Action Section for current user */}
        {session.status === 'pending' && (
          <div className="pt-4 border-t border-card-border">
            {isEligibleToVote ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300">
                    Your Vote: {myVote ? `Current vote is "${myVote.vote}" (you can change it)` : 'Not yet cast'}
                  </span>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => handleVote('approve')}
                    disabled={isVoting}
                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Approve Session</span>
                  </button>

                  <button
                    onClick={() => setShowRejectModal(true)}
                    disabled={isVoting}
                    className="flex-1 py-2.5 bg-red-600/80 hover:bg-red-600 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-2"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Reject Session</span>
                  </button>
                </div>
              </div>
            ) : isSubmitter ? (
              <div className="p-3 bg-surface-100 rounded-xl text-xs text-slate-400 text-center">
                You created this session. Per security rules, you cannot approve or vote on your own submission.
              </div>
            ) : !isParticipant ? (
              <div className="p-3 bg-surface-100 rounded-xl text-xs text-slate-400 text-center">
                Only participants of this session can approve or reject it.
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Reject Modal with optional reason */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-card-border p-6 rounded-2xl max-w-sm w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-400" />
              Reject Session
            </h3>
            <p className="text-xs text-slate-400">
              Provide a reason so the creator can correct the results and resubmit.
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Incorrect win count for Tanvir, should be 2..."
              rows={3}
              className="w-full bg-surface-100 border border-card-border rounded-xl p-3 text-white text-xs focus:outline-none focus:border-red-500"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setShowRejectModal(false)}
                className="flex-1 py-2 bg-surface-100 text-slate-300 rounded-xl text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => handleVote('reject')}
                disabled={isVoting}
                className="flex-1 py-2 bg-red-600 text-white rounded-xl text-xs font-bold hover:bg-red-500 transition"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
