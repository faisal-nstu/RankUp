import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  PlusCircle, 
  Trash2, 
  AlertTriangle, 
  Check, 
  HelpCircle,
  Calendar,
  Users
} from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';

interface ParticipantEntry {
  userId: string;
  wins: number;
}

export const RecordSessionScreen: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { members, recordSession, checkDuplicate } = useGroup();

  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [participants, setParticipants] = useState<ParticipantEntry[]>([
    { userId: user?.id || (members[0]?.user_id || ''), wins: 0 },
    { userId: members.find(m => m.user_id !== user?.id)?.user_id || '', wins: 0 },
  ]);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const totalMatches = participants.reduce((sum, p) => sum + (Number(p.wins) || 0), 0);
  const duplicateSession = checkDuplicate(sessionDate, participants.map(p => p.userId).filter(Boolean));

  const addParticipant = () => {
    const selectedIds = new Set(participants.map(p => p.userId));
    const available = members.find(m => !selectedIds.has(m.user_id));
    if (available) {
      setParticipants([...participants, { userId: available.user_id, wins: 0 }]);
    } else {
      setParticipants([...participants, { userId: '', wins: 0 }]);
    }
  };

  const removeParticipant = (index: number) => {
    if (participants.length <= 2) {
      setErrorMessage('A session must have at least 2 participants.');
      return;
    }
    setParticipants(participants.filter((_, idx) => idx !== index));
  };

  const updateParticipantUser = (index: number, userId: string) => {
    const updated = [...participants];
    updated[index].userId = userId;
    setParticipants(updated);
    setErrorMessage(null);
  };

  const updateParticipantWins = (index: number, wins: number) => {
    const updated = [...participants];
    updated[index].wins = Math.max(0, wins);
    setParticipants(updated);
    setErrorMessage(null);
  };

  const validate = (): boolean => {
    if (!sessionDate) {
      setErrorMessage('Please select a session date.');
      return false;
    }
    if (participants.length < 2) {
      setErrorMessage('A session requires at least 2 participating players.');
      return false;
    }

    const ids = participants.map(p => p.userId);
    if (ids.some(id => !id)) {
      setErrorMessage('All participant slots must have a player selected.');
      return false;
    }

    const uniqueIds = new Set(ids);
    if (uniqueIds.size !== ids.length) {
      setErrorMessage('Duplicate players selected. Each player must appear only once.');
      return false;
    }

    if (totalMatches <= 0) {
      setErrorMessage('Total matches recorded must be at least 1 win.');
      return false;
    }

    setErrorMessage(null);
    return true;
  };

  const handleReviewClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      setIsReviewOpen(true);
    }
  };

  const handleFinalSubmit = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const created = await recordSession(
        sessionDate,
        participants.map(p => ({ userId: p.userId, wins: Number(p.wins) }))
      );
      setIsReviewOpen(false);
      navigate(`/session/${created.id}`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to submit session.');
      setIsReviewOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-4 animate-fadeIn">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-black uppercase tracking-tight">Record Session</h1>
        <p className="text-xs font-semibold text-black/70">
          Enter individual match wins for each player. Total matches calculate automatically.
        </p>
      </div>

      {errorMessage && (
        <div className="p-3 bg-black text-white rounded-2xl text-xs flex items-center gap-2 border-2 border-black">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 text-yellow-400" />
          <span>{errorMessage}</span>
        </div>
      )}

      {duplicateSession && (
        <div className="p-3.5 bg-black text-white rounded-2xl text-xs flex items-start gap-2.5 border-2 border-black">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 text-yellow-400 mt-0.5" />
          <div>
            <p className="font-black text-yellow-400 uppercase">Duplicate Date Warning</p>
            <p className="mt-0.5 text-white/80">
              Another session exists on <strong>{sessionDate}</strong>. Verify you are not re-recording the same match.
            </p>
          </div>
        </div>
      )}

      {/* Main Bold Card Form */}
      <form onSubmit={handleReviewClick} className="bg-black text-white p-5 rounded-[28px] shadow-2xl space-y-5 border-2 border-black">
        {/* Date Field */}
        <div>
          <label className="block text-[11px] font-black uppercase tracking-wider text-white/70 mb-1.5 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" /> Session Date
          </label>
          <input
            type="date"
            value={sessionDate}
            onChange={(e) => setSessionDate(e.target.value)}
            className="w-full bg-white text-black font-extrabold rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
            required
          />
        </div>

        {/* Participating Players & Wins */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-black uppercase tracking-wider text-white/70 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" /> Players & Match Wins ({participants.length})
            </label>
            <button
              type="button"
              onClick={addParticipant}
              className="text-xs text-yellow-400 hover:text-white font-black flex items-center gap-1 transition"
            >
              <PlusCircle className="w-3.5 h-3.5" /> Add Player
            </button>
          </div>

          <div className="space-y-2">
            {participants.map((entry, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 p-2.5 bg-white/10 rounded-2xl border border-white/10"
              >
                <div className="flex-1">
                  <select
                    value={entry.userId}
                    onChange={(e) => updateParticipantUser(idx, e.target.value)}
                    className="w-full bg-black text-white font-bold rounded-xl px-3 py-2 text-xs border border-white/20 focus:outline-none"
                  >
                    <option value="" disabled>Select Player...</option>
                    {members.map(m => (
                      <option key={m.user_id} value={m.user_id}>
                        {m.profile?.display_name || 'Member'} {m.user_id === user?.id ? '(You)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="w-24">
                  <div className="flex items-center bg-black border border-white/20 rounded-xl px-2 py-1.5">
                    <input
                      type="number"
                      min="0"
                      value={entry.wins}
                      onChange={(e) => updateParticipantWins(idx, parseInt(e.target.value) || 0)}
                      className="w-full bg-transparent text-white text-center font-black text-sm focus:outline-none"
                    />
                    <span className="text-[10px] text-white/50 uppercase font-bold pr-1">w</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => removeParticipant(idx)}
                  className="p-1.5 text-white/50 hover:text-red-400 rounded-lg transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Auto Computed Total Matches */}
        <div className="p-3.5 bg-white/10 rounded-2xl border border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-white/60" />
            <span className="text-xs font-bold text-white/80">Total Matches Played:</span>
          </div>
          <span className="text-xl font-black text-white">{totalMatches} matches</span>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          className="w-full py-3.5 bg-white text-black hover:bg-white/90 font-black rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2 uppercase tracking-wider text-sm active:scale-95"
        >
          <span>Review Submission</span>
        </button>
      </form>

      {/* Review Modal Dialog */}
      {isReviewOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-black text-white border-2 border-black p-6 rounded-3xl max-w-sm w-full space-y-4 shadow-2xl animate-scaleIn">
            <h2 className="text-lg font-black uppercase">Review Session</h2>
            <p className="text-xs text-white/70">
              Session will be submitted with status <strong>Pending</strong>. A strict &gt;50% majority of participants must approve it.
            </p>

            <div className="bg-white/10 p-4 rounded-2xl space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-white/60">Date:</span>
                <span className="font-bold">{sessionDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Total Matches:</span>
                <span className="font-black text-base">{totalMatches}</span>
              </div>
              <div className="pt-2 border-t border-white/10 mt-2 space-y-1">
                {participants.map(p => {
                  const prof = members.find(m => m.user_id === p.userId)?.profile;
                  return (
                    <div key={p.userId} className="flex justify-between">
                      <span className="text-white/80">{prof?.display_name || 'Player'}:</span>
                      <span className="font-black">{p.wins} wins</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsReviewOpen(false)}
                className="flex-1 py-3 bg-white/20 hover:bg-white/30 text-white font-bold rounded-xl text-xs transition"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={isSubmitting}
                className="flex-1 py-3 bg-white text-black hover:bg-white/90 font-black rounded-xl text-xs transition flex items-center justify-center gap-1.5"
              >
                {isSubmitting ? 'Submitting...' : (
                  <>
                    <Check className="w-4 h-4" /> Confirm
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
