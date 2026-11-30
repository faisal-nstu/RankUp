import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, Trash2, Calendar, Users, Check } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

interface ParticipantEntry {
  userId: string;
  wins: number;
}

export const RecordSessionScreen: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { members, recordSession, checkDuplicate } = useGroup();
  const { themeConfig } = useTheme();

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
    <div className="max-w-md mx-auto space-y-4 animate-fadeIn">
      <div>
        <p
          className="text-[10px] font-black uppercase font-mono tracking-widest opacity-60"
          style={{ color: themeConfig.screenText }}
        >
          GAME NIGHT ENTRY
        </p>
        <h1
          className="text-3xl font-black uppercase tracking-tighter"
          style={{ color: themeConfig.screenText }}
        >
          LOG SESSION
        </h1>
      </div>

      {errorMessage && (
        <div
          className="p-3 text-xs font-mono font-bold border-2"
          style={{
            backgroundColor: themeConfig.boxBg,
            color: themeConfig.boxText,
            borderColor: themeConfig.border,
          }}
        >
          ! {errorMessage}
        </div>
      )}

      {duplicateSession && (
        <div
          className="p-3 text-xs font-mono border-2"
          style={{
            backgroundColor: themeConfig.boxBg,
            color: themeConfig.boxText,
            borderColor: themeConfig.border,
          }}
        >
          <p className="font-black uppercase">WARNING: DUPLICATE DATE</p>
          <p className="opacity-80">Another session exists on {sessionDate}. Verify before submitting.</p>
        </div>
      )}

      {/* Main Square Box Form */}
      <form
        onSubmit={handleReviewClick}
        className="p-5 rounded-none border-2 shadow-2xl space-y-5"
        style={{
          backgroundColor: themeConfig.boxBg,
          color: themeConfig.boxText,
          borderColor: themeConfig.border,
        }}
      >
        {/* Date Field */}
        <div>
          <label className="block text-[11px] font-mono font-black uppercase tracking-wider opacity-70 mb-1 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" /> Date of Session
          </label>
          <input
            type="date"
            value={sessionDate}
            onChange={(e) => setSessionDate(e.target.value)}
            className="w-full font-mono font-black text-sm p-3 border-2 rounded-none focus:outline-none"
            style={{
              backgroundColor: themeConfig.buttonBg,
              color: themeConfig.buttonText,
              borderColor: themeConfig.border,
            }}
            required
          />
        </div>

        {/* Participating Players */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-mono font-black uppercase tracking-wider opacity-70 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" /> Players & Wins
            </label>
            <button
              type="button"
              onClick={addParticipant}
              className="text-xs font-mono font-black uppercase underline flex items-center gap-1"
            >
              <PlusCircle className="w-3.5 h-3.5" /> + ADD
            </button>
          </div>

          <div className="space-y-2">
            {participants.map((entry, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 p-2 border"
                style={{ borderColor: 'currentColor', opacity: 0.9 }}
              >
                <div className="flex-1">
                  <select
                    value={entry.userId}
                    onChange={(e) => updateParticipantUser(idx, e.target.value)}
                    className="w-full font-mono text-xs font-bold p-2 border rounded-none focus:outline-none"
                    style={{
                      backgroundColor: themeConfig.boxBg,
                      color: themeConfig.boxText,
                      borderColor: 'currentColor',
                    }}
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
                  <div
                    className="flex items-center border px-2 py-1"
                    style={{ borderColor: 'currentColor', backgroundColor: themeConfig.boxBg }}
                  >
                    <input
                      type="number"
                      min="0"
                      value={entry.wins}
                      onChange={(e) => updateParticipantWins(idx, parseInt(e.target.value) || 0)}
                      className="w-full bg-transparent text-center font-mono font-black text-sm focus:outline-none"
                    />
                    <span className="text-[10px] font-mono opacity-60 font-bold uppercase pr-1">W</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => removeParticipant(idx)}
                  className="p-1.5 opacity-60 hover:opacity-100"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Calculated Matches */}
        <div
          className="p-3 border font-mono flex items-center justify-between"
          style={{ borderColor: 'currentColor' }}
        >
          <span className="text-xs uppercase font-bold opacity-70">TOTAL MATCHES:</span>
          <span className="text-xl font-black">{totalMatches}</span>
        </div>

        <button
          type="submit"
          className="w-full py-4 font-mono font-black uppercase tracking-widest text-sm rounded-none border-2 transition-all transform active:scale-95 shadow-xl"
          style={{
            backgroundColor: themeConfig.buttonBg,
            color: themeConfig.buttonText,
            borderColor: themeConfig.border,
          }}
        >
          REVIEW SUBMISSION
        </button>
      </form>

      {/* Review Dialog */}
      {isReviewOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div
            className="p-6 rounded-none max-w-sm w-full space-y-4 border-2 shadow-2xl"
            style={{
              backgroundColor: themeConfig.boxBg,
              color: themeConfig.boxText,
              borderColor: themeConfig.border,
            }}
          >
            <h2 className="text-lg font-black uppercase font-mono tracking-tight">CONFIRM DETAILS</h2>
            <div
              className="p-3 font-mono text-xs space-y-1.5 border"
              style={{ borderColor: 'currentColor' }}
            >
              <div className="flex justify-between">
                <span className="opacity-70">DATE:</span>
                <span className="font-bold">{sessionDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-70">TOTAL MATCHES:</span>
                <span className="font-black">{totalMatches}</span>
              </div>
              <div className="pt-2 border-t border-current/20 space-y-1">
                {participants.map(p => {
                  const prof = members.find(m => m.user_id === p.userId)?.profile;
                  return (
                    <div key={p.userId} className="flex justify-between">
                      <span className="opacity-80">{prof?.display_name || 'Player'}:</span>
                      <span className="font-black">{p.wins} wins</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2 font-mono">
              <button
                type="button"
                onClick={() => setIsReviewOpen(false)}
                className="flex-1 py-3 text-xs font-black uppercase border"
                style={{ borderColor: 'currentColor' }}
              >
                BACK
              </button>
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={isSubmitting}
                className="flex-1 py-3 text-xs font-black uppercase border-2 flex items-center justify-center gap-1"
                style={{
                  backgroundColor: themeConfig.buttonBg,
                  color: themeConfig.buttonText,
                  borderColor: themeConfig.border,
                }}
              >
                {isSubmitting ? 'SAVING...' : 'CONFIRM'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
