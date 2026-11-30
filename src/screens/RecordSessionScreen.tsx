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

  // Auto calculate total matches
  const totalMatches = participants.reduce((sum, p) => sum + (Number(p.wins) || 0), 0);

  // Duplicate warning detection
  const duplicateSession = checkDuplicate(sessionDate, participants.map(p => p.userId).filter(Boolean));

  const addParticipant = () => {
    // Find a member not already selected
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

  const availableMembers = members;

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-white">Record Session</h1>
        <p className="text-sm text-slate-400">
          Enter individual match wins for each participant. Total matches are calculated automatically.
        </p>
      </div>

      {errorMessage && (
        <div className="p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Duplicate warning notification */}
      {duplicateSession && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/40 rounded-xl text-amber-300 text-xs flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-400 mt-0.5" />
          <div>
            <p className="font-bold text-amber-200">Possible Duplicate Session Warning</p>
            <p className="mt-0.5">
              Another session is already recorded on <strong>{sessionDate}</strong> with overlapping players ({duplicateSession.total_matches} matches, status: {duplicateSession.status}). Please verify you are not recording the same session twice.
            </p>
          </div>
        </div>
      )}

      {/* Form Card */}
      <form onSubmit={handleReviewClick} className="bg-card border border-card-border p-6 rounded-2xl shadow-xl space-y-6">
        {/* Date Field */}
        <div>
          <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-primary" />
            Session Date
          </label>
          <input
            type="date"
            value={sessionDate}
            onChange={(e) => setSessionDate(e.target.value)}
            className="w-full bg-surface-100 border border-card-border rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary"
            required
          />
        </div>

        {/* Participating Players & Wins */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-4 h-4 text-primary" />
              Participants & Match Wins ({participants.length})
            </label>
            <button
              type="button"
              onClick={addParticipant}
              className="text-xs text-primary hover:text-primary-light font-semibold flex items-center gap-1"
            >
              <PlusCircle className="w-3.5 h-3.5" /> Add Player
            </button>
          </div>

          <p className="text-xs text-slate-500">
            Note: Players who did not participate in this session must NOT be included.
          </p>

          <div className="space-y-3">
            {participants.map((entry, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 p-3 bg-surface-100/60 rounded-xl border border-card-border"
              >
                {/* Player Select */}
                <div className="flex-1">
                  <select
                    value={entry.userId}
                    onChange={(e) => updateParticipantUser(idx, e.target.value)}
                    className="w-full bg-surface-200 border border-card-border rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary"
                  >
                    <option value="" disabled>Select Player...</option>
                    {availableMembers.map(m => (
                      <option key={m.user_id} value={m.user_id}>
                        {m.profile?.display_name || 'Member'} {m.user_id === user?.id ? '(You)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Wins Input */}
                <div className="w-28">
                  <div className="flex items-center bg-surface-200 border border-card-border rounded-lg px-2 py-1">
                    <input
                      type="number"
                      min="0"
                      value={entry.wins}
                      onChange={(e) => updateParticipantWins(idx, parseInt(e.target.value) || 0)}
                      className="w-full bg-transparent text-white text-center font-bold text-sm focus:outline-none"
                    />
                    <span className="text-xs text-slate-400 pr-1">wins</span>
                  </div>
                </div>

                {/* Remove button */}
                <button
                  type="button"
                  onClick={() => removeParticipant(idx)}
                  className="p-2 text-slate-500 hover:text-red-400 rounded-lg hover:bg-surface-200 transition"
                  title="Remove player"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Auto Computed Total Matches Banner */}
        <div className="p-4 bg-surface-100 rounded-xl border border-card-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-slate-400" />
            <span className="text-sm font-medium text-slate-300">Total Matches Played:</span>
          </div>
          <span className="text-xl font-black text-purple-400">{totalMatches} matches</span>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          className="w-full py-3 bg-primary hover:bg-primary-hover text-white font-bold rounded-xl shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-2"
        >
          <span>Review Submission</span>
        </button>
      </form>

      {/* Review Modal Dialog */}
      {isReviewOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-card-border p-6 rounded-2xl max-w-md w-full shadow-2xl space-y-5 animate-scaleIn">
            <h2 className="text-lg font-bold text-white">Review Session Details</h2>
            <p className="text-xs text-slate-400">
              Please review before submitting. The session will be created with status <strong>Pending</strong> and will require majority approval from session participants.
            </p>

            <div className="bg-surface-100 p-4 rounded-xl border border-card-border space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Date:</span>
                <span className="font-semibold text-white">{sessionDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Submitter:</span>
                <span className="font-semibold text-white">{user?.display_name} (Cannot self-approve)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Total Matches:</span>
                <span className="font-bold text-purple-400">{totalMatches}</span>
              </div>

              <div className="pt-2 border-t border-card-border mt-2">
                <p className="text-xs font-semibold text-slate-300 mb-1">Participants Breakdown:</p>
                <div className="space-y-1">
                  {participants.map(p => {
                    const prof = members.find(m => m.user_id === p.userId)?.profile;
                    return (
                      <div key={p.userId} className="flex justify-between text-xs">
                        <span className="text-slate-300">{prof?.display_name || 'Player'}:</span>
                        <span className="font-bold text-white">{p.wins} wins</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setIsReviewOpen(false)}
                className="flex-1 py-2.5 bg-surface-100 hover:bg-surface-200 text-slate-300 font-semibold rounded-xl text-sm transition"
              >
                Edit Entries
              </button>
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={isSubmitting}
                className="flex-1 py-2.5 bg-primary hover:bg-primary-hover text-white font-bold rounded-xl text-sm transition flex items-center justify-center gap-1.5 shadow-lg shadow-primary/20"
              >
                {isSubmitting ? 'Submitting...' : (
                  <>
                    <Check className="w-4 h-4" /> Confirm & Submit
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
