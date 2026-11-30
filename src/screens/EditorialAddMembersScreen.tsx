import React, { useState } from 'react';
import { Users, Copy, Check, Share2, LogIn, Plus } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../lib/utils';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { PlayerAvatar } from '../components/ui/PlayerAvatar';

export const EditorialAddMembersScreen: React.FC = () => {
  const { user } = useAuth();
  const { activeGroup, members, joinGroup, createGroup } = useGroup();

  const [copied, setCopied] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const inviteLink = activeGroup
    ? `${window.location.origin}${window.location.pathname}#/join/${activeGroup.invite_code}`
    : '';

  const copyInviteLink = () => {
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setSuccessMsg('INVITATION LINK COPIED TO CLIPBOARD');
    setTimeout(() => {
      setCopied(false);
      setSuccessMsg(null);
    }, 2500);
  };

  const handleJoinWithCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCodeInput.trim()) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await joinGroup(inviteCodeInput.trim());
      setSuccessMsg('SUCCESSFULLY JOINED GROUP');
      setInviteCodeInput('');
    } catch (err: any) {
      setErrorMsg(err.message || 'INVALID INVITATION CODE');
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await createGroup(newGroupName.trim(), '');
      setSuccessMsg(`CREATED GROUP "${newGroupName.trim().toUpperCase()}"`);
      setNewGroupName('');
    } catch (err: any) {
      setErrorMsg(err.message || 'FAILED TO CREATE GROUP');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
      {/* Editorial Header */}
      <div className="border-b-4 border-deep-black pb-3">
        <p className="font-mono text-xs uppercase tracking-widest text-deep-black/60 font-bold">
          ROSTER & ACCESS CONTROL
        </p>
        <h1 className="font-display font-black text-4xl sm:text-5xl uppercase tracking-tighter text-deep-black">
          GROUP MEMBERS
        </h1>
        <p className="font-mono text-xs uppercase tracking-wider text-deep-black/80 mt-1">
          Share your private league invite link or switch between groups.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 bg-deep-black text-white border-2 border-deep-black shadow-brutal font-mono text-xs uppercase tracking-wider">
          ! {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-primary text-deep-black border-2 border-deep-black shadow-brutal font-mono text-xs uppercase tracking-wider flex items-center gap-2 font-black">
          <Check className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Shareable Invite Box */}
      {activeGroup && (
        <div className="border-4 border-deep-black bg-warm-cream p-6 shadow-brutal-lg space-y-4">
          <div className="flex items-center justify-between border-b-2 border-deep-black pb-2">
            <div>
              <span className="font-mono text-[10px] font-black uppercase text-deep-black/60">
                ACTIVE LEAGUE: {activeGroup.name}
              </span>
              <h2 className="font-display font-black text-xl uppercase tracking-tight">
                SHAREABLE INVITATION
              </h2>
            </div>
            <span className="font-mono text-xs font-black uppercase bg-primary px-2.5 py-1 border border-deep-black shadow-brutal-sm">
              CODE: {activeGroup.invite_code}
            </span>
          </div>

          <p className="font-mono text-xs uppercase text-deep-black/80 leading-relaxed">
            Send this URL to your friends. Anyone with this valid link joins immediately without requiring admin intervention.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex-1 border-2 border-deep-black bg-white px-3.5 py-2.5 font-mono text-xs text-deep-black font-bold truncate shadow-brutal-sm">
              {inviteLink}
            </div>
            <button
              onClick={copyInviteLink}
              className="py-2.5 px-5 bg-deep-black text-primary hover:bg-neutral-900 border-2 border-deep-black font-display font-black text-xs uppercase tracking-wider shadow-brutal cursor-pointer shrink-0 transition"
            >
              {copied ? 'COPIED!' : 'COPY LINK'}
            </button>
          </div>
        </div>
      )}

      {/* Members Directory */}
      {activeGroup && (
        <div className="border-4 border-deep-black bg-warm-cream shadow-brutal-lg overflow-hidden">
          <div className="p-4 sm:p-5 border-b-4 border-deep-black bg-primary flex items-center justify-between">
            <h3 className="font-display font-black text-xl uppercase tracking-tight text-deep-black">
              ROSTER DIRECTORY ({members.length} PLAYERS)
            </h3>
            <span className="font-mono text-xs uppercase text-deep-black/70">
              AUTHENTICATED USERS
            </span>
          </div>

          <div className="divide-y-2 divide-deep-black">
            {members.map(member => (
              <div
                key={member.id}
                className="p-4 px-5 flex items-center justify-between hover:bg-white transition"
              >
                <div className="flex items-center gap-3">
                  <PlayerAvatar
                    displayName={member.profile?.display_name || 'Member'}
                    avatarUrl={member.profile?.avatar_url}
                    size="sm"
                  />
                  <div>
                    <span className="font-display font-black text-base uppercase text-deep-black">
                      {member.profile?.display_name || 'Member'}
                    </span>
                    {member.user_id === user?.id && (
                      <span className="ml-2 font-mono text-[9px] font-black uppercase bg-primary text-deep-black px-1.5 py-0.5 border border-deep-black">
                        YOU
                      </span>
                    )}
                    <p className="font-mono text-[10px] uppercase text-deep-black/60">
                      JOINED {formatDate(member.joined_at)}
                    </p>
                  </div>
                </div>

                {member.role === 'admin' && (
                  <span className="font-mono text-[10px] font-black uppercase px-2 py-0.5 bg-deep-black text-primary border border-deep-black">
                    ADMIN
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Join Another Group via Code */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="border-4 border-deep-black bg-warm-cream p-5 shadow-brutal space-y-3">
          <h3 className="font-display font-black text-lg uppercase tracking-tight flex items-center gap-2">
            <LogIn className="w-4 h-4" /> JOIN LEAGUE VIA CODE
          </h3>
          <form onSubmit={handleJoinWithCode} className="space-y-3">
            <input
              type="text"
              placeholder="ENTER INVITE CODE..."
              value={inviteCodeInput}
              onChange={(e) => setInviteCodeInput(e.target.value)}
              className="w-full font-mono font-black uppercase p-3 text-xs border-2 border-deep-black bg-white shadow-brutal-sm focus:outline-none"
            />
            <PrimaryButton type="submit" className="py-3 text-xs">
              JOIN GROUP
            </PrimaryButton>
          </form>
        </div>

        <div className="border-4 border-deep-black bg-warm-cream p-5 shadow-brutal space-y-3">
          <h3 className="font-display font-black text-lg uppercase tracking-tight flex items-center gap-2">
            <Plus className="w-4 h-4" /> CREATE NEW LEAGUE
          </h3>
          <form onSubmit={handleCreateGroup} className="space-y-3">
            <input
              type="text"
              placeholder="NEW GROUP NAME..."
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              className="w-full font-display font-bold p-3 text-xs border-2 border-deep-black bg-white shadow-brutal-sm focus:outline-none uppercase"
            />
            <PrimaryButton type="submit" variant="cream" className="py-3 text-xs">
              CREATE LEAGUE
            </PrimaryButton>
          </form>
        </div>
      </div>
    </div>
  );
};
