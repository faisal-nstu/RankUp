import React, { useEffect, useState } from 'react';
import { X, Users, Plus, Check, Copy, Link2 } from 'lucide-react';
import { useGroup } from '../../context/GroupContext';
import { useAuth } from '../../context/AuthContext';
import { PrimaryButton } from './PrimaryButton';

const CIRCLE_PRESETS = ['FRIENDS', 'FAMILY', 'SQUAD', 'OFFICE', 'HOSTEL'];

interface CircleSwitcherSheetProps {
  open: boolean;
  onClose: () => void;
  initialShowCreate?: boolean;
}

export const CircleSwitcherSheet: React.FC<CircleSwitcherSheetProps> = ({
  open,
  onClose,
  initialShowCreate = false,
}) => {
  const { user } = useAuth();
  const { circles, activeCircle, selectCircle, createCircle, joinCircleByInvite, allPlayers } = useGroup();

  const [showCreate, setShowCreate] = useState(initialShowCreate);
  const [newCircleName, setNewCircleName] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [joinCode, setJoinCode] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setShowCreate(initialShowCreate);
      setErrorMsg(null);
    }
  }, [open, initialShowCreate]);

  if (!open) return null;

  const otherPlayers = allPlayers.filter(p => p.id !== user?.id);

  const toggleMember = (id: string) => {
    setSelectedMemberIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSelect = (circleId: string) => {
    selectCircle(circleId);
    onClose();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCircleName.trim()) {
      setErrorMsg('Please enter or pick a circle name.');
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await createCircle(newCircleName.trim().toUpperCase(), selectedMemberIds);
      setNewCircleName('');
      setSelectedMemberIds([]);
      setShowCreate(false);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not create circle.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyActiveInvite = () => {
    if (!activeCircle?.invite_code) return;
    const link = `${window.location.origin}${window.location.pathname}#/join/${activeCircle.invite_code}`;
    navigator.clipboard.writeText(link);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const joinedId = await joinCircleByInvite(joinCode);
      if (!joinedId) {
        setErrorMsg('No circle found with that invite code.');
        return;
      }
      setJoinCode('');
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not join circle.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-warm-cream border-4 border-deep-black shadow-brutal-lg max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b-4 border-deep-black bg-primary flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-deep-black" />
            <h2 className="font-display font-black text-xl uppercase tracking-tight text-deep-black">
              {showCreate ? 'NEW CIRCLE' : 'SWITCH CIRCLE'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close circle switcher"
            className="p-1.5 border-2 border-deep-black bg-warm-cream text-deep-black hover:bg-deep-black hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {errorMsg && (
            <div className="p-3 bg-deep-black text-white border-2 border-deep-black font-mono text-xs uppercase">
              ! {errorMsg}
            </div>
          )}

          {!showCreate ? (
            <>
              {circles.length === 0 ? (
                <p className="font-mono text-xs uppercase text-deep-black/70 text-center py-4">
                  You are not in any circles yet. Create your first one below!
                </p>
              ) : (
                <div className="space-y-2.5">
                  {circles.map(circle => {
                    const isActive = activeCircle?.id === circle.id;
                    const memberCount = circle.member_ids?.length || 1;
                    return (
                      <button
                        key={circle.id}
                        type="button"
                        onClick={() => handleSelect(circle.id)}
                        className={`w-full text-left p-3.5 border-2 border-deep-black flex items-center justify-between gap-3 transition cursor-pointer ${
                          isActive
                            ? 'bg-deep-black text-primary shadow-brutal-sm'
                            : 'bg-white text-deep-black hover:bg-primary/30'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-display font-black text-base uppercase tracking-wide truncate">
                            {circle.name}
                          </div>
                          <div
                            className={`font-mono text-[10px] uppercase tracking-wider ${
                              isActive ? 'text-primary/80' : 'text-deep-black/60'
                            }`}
                          >
                            {memberCount} {memberCount === 1 ? 'MEMBER' : 'MEMBERS'}
                          </div>
                        </div>
                        {isActive && (
                          <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 bg-primary text-deep-black font-mono text-[10px] font-black uppercase border border-deep-black">
                            <Check className="w-3 h-3" /> ACTIVE
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setShowCreate(true);
                }}
                className="w-full py-3 px-4 border-2 border-dashed border-deep-black bg-white hover:bg-primary text-deep-black font-display font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" /> CREATE NEW CIRCLE
              </button>

              {activeCircle?.invite_code && (
                <button
                  type="button"
                  onClick={handleCopyActiveInvite}
                  className="w-full py-2.5 px-4 border-2 border-deep-black bg-primary/40 hover:bg-primary text-deep-black font-mono font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {copiedInvite ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>
                    {copiedInvite
                      ? `${activeCircle.name} INVITE LINK COPIED!`
                      : `COPY ${activeCircle.name} INVITE LINK (${activeCircle.invite_code})`}
                  </span>
                </button>
              )}

              <form onSubmit={handleJoinByCode} className="pt-2 border-t-2 border-deep-black/20 flex gap-2">
                <input
                  type="text"
                  placeholder="ENTER CIRCLE INVITE CODE..."
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  className="flex-1 px-3 py-2 border-2 border-deep-black bg-white font-mono font-black uppercase text-xs text-deep-black focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting || !joinCode.trim()}
                  className="px-3 py-2 border-2 border-deep-black bg-deep-black text-primary font-display font-black text-xs uppercase cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                >
                  <Link2 className="w-3.5 h-3.5" /> JOIN
                </button>
              </form>
            </>
          ) : (
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <p className="font-mono text-[10px] font-black uppercase tracking-wider text-deep-black/70 mb-2">
                  QUICK PICK OR TYPE YOUR OWN
                </p>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {CIRCLE_PRESETS.map(preset => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setNewCircleName(preset)}
                      className={`px-2.5 py-1 border-2 border-deep-black font-mono text-[11px] font-black uppercase cursor-pointer transition ${
                        newCircleName.toUpperCase() === preset
                          ? 'bg-deep-black text-primary'
                          : 'bg-white text-deep-black hover:bg-primary/40'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  required
                  placeholder="e.g. WEEKEND CREW"
                  value={newCircleName}
                  onChange={(e) => setNewCircleName(e.target.value)}
                  className="w-full p-3 border-2 border-deep-black bg-white font-display font-black uppercase text-sm text-deep-black shadow-brutal-sm focus:outline-none"
                />
              </div>

              {otherPlayers.length > 0 && (
                <div>
                  <p className="font-mono text-[10px] font-black uppercase tracking-wider text-deep-black/70 mb-2">
                    ADD PLAYERS TO THIS CIRCLE (OPTIONAL)
                  </p>
                  <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-1">
                    {otherPlayers.map(p => {
                      const selected = selectedMemberIds.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => toggleMember(p.id)}
                          className={`px-3 py-1.5 border-2 border-deep-black font-display font-black text-xs uppercase cursor-pointer transition ${
                            selected
                              ? 'bg-deep-black text-primary shadow-brutal-sm'
                              : 'bg-white text-deep-black hover:bg-black/5'
                          }`}
                        >
                          {selected ? '✓ ' : '+ '}
                          {p.display_name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                {circles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreate(false);
                      setErrorMsg(null);
                    }}
                    className="px-4 py-3 border-2 border-deep-black bg-white text-deep-black font-display font-black text-xs uppercase cursor-pointer hover:bg-black/5"
                  >
                    BACK
                  </button>
                )}
                <PrimaryButton type="submit" disabled={submitting}>
                  <span>{submitting ? 'CREATING...' : 'CREATE CIRCLE'}</span>
                </PrimaryButton>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
