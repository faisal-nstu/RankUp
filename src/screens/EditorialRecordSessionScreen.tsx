import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, Trash2, Calendar, Users, Check, AlertTriangle } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SecondaryButton } from '../components/ui/SecondaryButton';

interface ParticipantEntry {
  userId: string;
  wins: number;
}

export const EditorialRecordSessionScreen: React.FC = () => {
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
      setErrorMessage('Duplicate players selected.');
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
    <div className="max-w-2xl mx-auto space-y-6 animate-fadeIn">
      {/* Editorial Header */}
      <div className="border-b-4 border-deep-black pb-3">
        <p className="font-mono text-xs uppercase tracking-widest text-deep-black/60 font-bold">
          SESSION ENTRY LOG
        </p>
        <h1 className="font-display font-black text-4xl sm:text-5xl uppercase tracking-tighter text-deep-black">
          NEW SESSION
        </h1>
        <p className="font-mono text-xs uppercase tracking-wider text-deep-black/80 mt-1">
          Input match wins for participating players. Submissions start as pending.
        </p>
      </div>

      {errorMessage && (
        <div className="p-4 bg-deep-black text-white border-2 border-deep-black shadow-brutal flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-primary shrink-0" />
          <span className="font-mono text-xs uppercase tracking-wider">{errorMessage}</span>
        </div>
      )}

      {duplicateSession && (
        <div className="p-4 bg-warm-cream border-2 border-deep-black shadow-brutal text-deep-black space-y-1">
          <p className="font-display font-black text-xs uppercase tracking-wider text-muted-gold">
            WARNING: POTENTIAL DUPLICATE DATE
          </p>
          <p className="font-mono text-xs text-deep-black/80">
            A session is already registered on <strong>{sessionDate}</strong>. Ensure you are not logging duplicate games.
          </p>
        </div>
      )}

      {/* Form Container */}
      <form onSubmit={handleReviewClick} className="border-4 border-deep-black bg-warm-cream p-6 shadow-brutal-lg space-y-6">
        {/* Date Field */}
        <div>
          <label className="block font-mono text-xs font-black uppercase tracking-wider text-deep-black mb-2 flex items-center gap-2">
            <Calendar className="w-4 h-4" /> SESSION DATE
          </label>
          <input
            type="date"
            value={sessionDate}
            onChange={(e) => setSessionDate(e.target.value)}
            className="w-full font-mono font-black text-base p-3.5 border-2 border-deep-black bg-white text-deep-black shadow-brutal-sm focus:outline-none"
            required
          />
        </div>

        {/* Participants & Wins */}
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b-2 border-deep-black pb-2">
            <label className="font-mono text-xs font-black uppercase tracking-wider text-deep-black flex items-center gap-2">
              <Users className="w-4 h-4" /> PARTICIPANTS & WINS ({participants.length})
            </label>
            <button
              type="button"
              onClick={addParticipant}
              className="font-display font-black text-xs uppercase bg-deep-black text-primary px-3 py-1 tracking-wider hover:bg-neutral-900 shadow-brutal-sm cursor-pointer"
            >
              + ADD PLAYER
            </button>
          </div>

          <div className="space-y-3 pt-1">
            {participants.map((entry, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 p-3 border-2 border-deep-black bg-white shadow-brutal-sm"
              >
                {/* Player Select */}
                <div className="flex-1">
                  <select
                    value={entry.userId}
                    onChange={(e) => updateParticipantUser(idx, e.target.value)}
                    className="w-full font-display font-black text-sm uppercase p-2.5 border-2 border-deep-black bg-warm-cream focus:outline-none"
                  >
                    <option value="" disabled>SELECT PLAYER...</option>
                    {members.map(m => (
                      <option key={m.user_id} value={m.user_id}>
                        {m.profile?.display_name || 'Member'} {m.user_id === user?.id ? '(YOU)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Big Wins Number Input */}
                <div className="w-28">
                  <div className="flex items-center border-2 border-deep-black bg-warm-cream px-2 py-1.5">
                    <input
                      type="number"
                      min="0"
                      value={entry.wins}
                      onChange={(e) => updateParticipantWins(idx, parseInt(e.target.value) || 0)}
                      className="w-full bg-transparent text-center font-display font-black text-xl text-deep-black focus:outline-none leading-none"
                    />
                    <span className="font-mono text-xs font-black opacity-60 pr-1">W</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => removeParticipant(idx)}
                  className="p-2 border border-deep-black hover:bg-deep-black hover:text-white transition cursor-pointer"
                  title="Remove player"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Automatic Total Match Computation Box */}
        <div className="p-4 border-2 border-deep-black bg-deep-black text-white flex items-center justify-between shadow-brutal-sm">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-primary font-bold">
              AUTOMATIC COMPUTATION
            </p>
            <p className="font-display font-black text-lg uppercase tracking-tight">
              TOTAL MATCHES IN SESSION
            </p>
          </div>
          <div className="font-display font-black text-4xl text-primary leading-none">
            {totalMatches}
          </div>
        </div>

        {/* Action Button */}
        <PrimaryButton type="submit">
          REVIEW SUBMISSION →
        </PrimaryButton>
      </form>

      {/* Review Modal Dialog */}
      {isReviewOpen && (
        <div className="fixed inset-0 bg-deep-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-warm-cream border-4 border-deep-black p-6 shadow-brutal-lg max-w-md w-full space-y-5 animate-scaleIn">
            <div className="border-b-2 border-deep-black pb-2">
              <span className="font-mono text-[10px] font-black uppercase text-deep-black/60">
                VERIFY DATA
              </span>
              <h2 className="font-display font-black text-2xl uppercase tracking-tight">
                CONFIRM SESSION
              </h2>
            </div>

            <p className="font-mono text-xs text-deep-black/80 leading-relaxed uppercase">
              The session will be registered with status <strong>PENDING</strong>. A strict majority (&gt;50%) of participating players must approve before wins are counted.
            </p>

            <div className="border-2 border-deep-black bg-white p-4 space-y-2 font-mono text-xs">
              <div className="flex justify-between">
                <span className="opacity-70">DATE:</span>
                <span className="font-bold">{sessionDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-70">SUBMITTER:</span>
                <span className="font-bold">{user?.display_name} (NO SELF-VOTE)</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-70">TOTAL MATCHES:</span>
                <span className="font-black text-base">{totalMatches}</span>
              </div>

              <div className="pt-2 border-t border-deep-black/20 space-y-1">
                {participants.map(p => {
                  const prof = members.find(m => m.user_id === p.userId)?.profile;
                  return (
                    <div key={p.userId} className="flex justify-between">
                      <span className="font-bold">{prof?.display_name || 'Player'}:</span>
                      <span className="font-black">{p.wins} WINS</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-3">
              <SecondaryButton
                type="button"
                onClick={() => setIsReviewOpen(false)}
                className="flex-1 bg-white hover:bg-neutral-100"
              >
                EDIT ENTRIES
              </SecondaryButton>
              <PrimaryButton
                type="button"
                onClick={handleFinalSubmit}
                disabled={isSubmitting}
                className="flex-1"
              >
                {isSubmitting ? 'SAVING...' : 'CONFIRM & SUBMIT'}
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
