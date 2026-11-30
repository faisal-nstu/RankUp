import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { formatDate } from '../lib/utils';

export const SessionDetailScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { sessions, castVote } = useGroup();
  const { themeConfig } = useTheme();

  const session = sessions.find(s => s.id === id);
  const [isVoting, setIsVoting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!session) {
    return (
      <div
        className="text-center py-12 max-w-sm mx-auto p-6 border-2 font-mono shadow-2xl"
        style={{
          backgroundColor: themeConfig.boxBg,
          color: themeConfig.boxText,
          borderColor: themeConfig.border,
        }}
      >
        <h2 className="text-lg font-black uppercase">SESSION NOT FOUND</h2>
        <Link
          to="/"
          className="mt-4 px-4 py-2 font-black uppercase text-xs inline-block border-2"
          style={{
            backgroundColor: themeConfig.buttonBg,
            color: themeConfig.buttonText,
            borderColor: themeConfig.border,
          }}
        >
          RETURN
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

  return (
    <div className="max-w-md mx-auto space-y-4 animate-fadeIn font-mono">
      <Link
        to="/approvals"
        className="inline-flex items-center gap-1 text-xs font-black uppercase tracking-wider mb-1"
        style={{ color: themeConfig.screenText }}
      >
        <ChevronLeft className="w-4 h-4" /> BACK TO APPROVALS
      </Link>

      <div
        className="p-5 rounded-none border-2 shadow-2xl space-y-4"
        style={{
          backgroundColor: themeConfig.boxBg,
          color: themeConfig.boxText,
          borderColor: themeConfig.border,
        }}
      >
        <div
          className="flex items-center justify-between pb-3 border-b"
          style={{ borderColor: 'currentColor', opacity: 0.9 }}
        >
          <div>
            <h1 className="text-xl font-black uppercase tracking-tight">
              {formatDate(session.session_date)}
            </h1>
            <p className="text-xs opacity-60 uppercase">
              SUBMITTED BY {session.creator?.display_name || 'MEMBER'}
            </p>
          </div>

          <span
            className="text-[10px] font-black uppercase px-2 py-0.5 border"
            style={{ borderColor: 'currentColor' }}
          >
            {session.status}
          </span>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-500/20 text-xs border border-red-500 font-bold">
            ! {errorMsg}
          </div>
        )}

        {/* Results */}
        <div className="space-y-2">
          <p className="text-[10px] font-black uppercase tracking-wider opacity-60">
            RESULTS ({session.total_matches} TOTAL MATCHES)
          </p>
          <div
            className="p-3.5 space-y-2 border"
            style={{ borderColor: 'currentColor', backgroundColor: 'rgba(128, 128, 128, 0.1)' }}
          >
            {participants.map(res => (
              <div key={res.user_id} className="flex justify-between items-center text-sm">
                <span className="font-bold uppercase">
                  {res.profile?.display_name || 'Player'}
                  {res.user_id === session.created_by && ' (SUBMITTER)'}
                </span>
                <span className="font-black text-base">{res.wins} WINS</span>
              </div>
            ))}
          </div>
        </div>

        {/* Vote Breakdown */}
        <div
          className="space-y-2 pt-2 border-t text-xs"
          style={{ borderColor: 'currentColor', opacity: 0.9 }}
        >
          <div className="flex justify-between font-bold opacity-80">
            <span>APPROVALS: {approvals.length} / {thresholdNeeded} NEEDED</span>
            <span>REJECTIONS: {rejections.length}</span>
          </div>

          {/* Voting Action */}
          {session.status === 'pending' && (
            <div className="pt-2">
              {isEligibleToVote ? (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleVote('reject')}
                    disabled={isVoting}
                    className="flex-1 py-3 text-xs font-black uppercase border-2 transition"
                    style={{
                      backgroundColor: 'transparent',
                      color: themeConfig.boxText,
                      borderColor: 'currentColor',
                    }}
                  >
                    REJECT
                  </button>
                  <button
                    onClick={() => handleVote('approve')}
                    disabled={isVoting}
                    className="flex-1 py-3 text-xs font-black uppercase border-2 transition shadow-md"
                    style={{
                      backgroundColor: themeConfig.buttonBg,
                      color: themeConfig.buttonText,
                      borderColor: themeConfig.border,
                    }}
                  >
                    APPROVE
                  </button>
                </div>
              ) : isSubmitter ? (
                <p className="text-xs opacity-60 text-center italic">
                  SUBMITTER CANNOT VOTE ON OWN SUBMISSION.
                </p>
              ) : !isParticipant ? (
                <p className="text-xs opacity-60 text-center italic">
                  ONLY PARTICIPANTS IN THIS MATCH CAN VOTE.
                </p>
              ) : myVote ? (
                <p className="text-xs text-center font-black uppercase">
                  YOU VOTED: {myVote.vote}
                </p>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
