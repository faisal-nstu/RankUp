import React, { useState } from 'react';
import { Copy, Check, LogIn, Plus } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export const AddMembersScreen: React.FC = () => {
  const { user } = useAuth();
  const { activeGroup, members, joinGroup, createGroup } = useGroup();
  const { theme } = useTheme();
  const isYellow = theme === 'black-yellow';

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
    setSuccessMsg('LINK COPIED TO CLIPBOARD');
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
      setSuccessMsg('JOINED GROUP');
      setInviteCodeInput('');
    } catch (err: any) {
      setErrorMsg(err.message || 'INVALID INVITE CODE');
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await createGroup(newGroupName.trim(), '');
      setSuccessMsg(`CREATED "${newGroupName.trim().toUpperCase()}"`);
      setNewGroupName('');
    } catch (err: any) {
      setErrorMsg(err.message || 'FAILED TO CREATE GROUP');
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-4 animate-fadeIn">
      <div>
        <p className={`text-[10px] font-black uppercase font-mono tracking-widest ${isYellow ? 'text-black/60' : 'text-white/60'}`}>
          ROSTER & INVITES
        </p>
        <h1 className={`text-3xl font-black uppercase tracking-tighter ${isYellow ? 'text-black' : 'text-white'}`}>
          MEMBERS
        </h1>
      </div>

      {errorMsg && (
        <div className={`p-3 text-xs font-mono font-bold border-2 ${
          isYellow ? 'bg-black text-white border-black' : 'bg-white text-black border-white'
        }`}>
          ! {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className={`p-3 text-xs font-mono font-bold border-2 flex items-center gap-1.5 ${
          isYellow ? 'bg-black text-white border-black' : 'bg-white text-black border-white'
        }`}>
          <Check className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Shareable Invite Box */}
      {activeGroup && (
        <div className={`p-5 rounded-none border-2 shadow-2xl space-y-3 font-mono ${
          isYellow ? 'bg-black text-white border-black' : 'bg-white text-black border-white'
        }`}>
          <div className="flex items-center justify-between border-b pb-2 border-current/20">
            <span className="text-[11px] font-black uppercase tracking-wider">SHAREABLE LINK</span>
            <span className="text-[10px] opacity-60">CODE: {activeGroup.invite_code}</span>
          </div>

          <div className="flex items-center gap-2">
            <div className={`flex-1 border px-3 py-2 text-xs font-mono truncate ${
              isYellow ? 'border-white/30 bg-white/5 text-white' : 'border-black/30 bg-black/5 text-black'
            }`}>
              {inviteLink}
            </div>
            <button
              onClick={copyInviteLink}
              className={`px-4 py-2 text-xs font-black uppercase border-2 transition active:scale-95 shrink-0 ${
                isYellow ? 'bg-white text-black border-white hover:bg-white/90' : 'bg-black text-white border-black hover:bg-black/90'
              }`}
            >
              {copied ? 'COPIED' : 'COPY'}
            </button>
          </div>
        </div>
      )}

      {/* Current Members List */}
      {activeGroup && (
        <div className={`rounded-none border-2 shadow-2xl overflow-hidden font-mono ${
          isYellow ? 'bg-black text-white border-black' : 'bg-white text-black border-white'
        }`}>
          <div className="p-3.5 px-4 border-b-2 flex items-center justify-between border-current/20">
            <span className="text-xs font-black uppercase tracking-wider">
              MEMBERS ({members.length})
            </span>
          </div>
          <div className="divide-y divide-current/15 max-h-56 overflow-y-auto">
            {members.map(member => (
              <div key={member.id} className="p-3.5 px-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={member.profile?.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${member.user_id}`}
                    alt={member.profile?.display_name}
                    className="w-7 h-7 rounded-none border border-current object-cover bg-white"
                  />
                  <span className="text-sm font-black uppercase tracking-tight">
                    {member.profile?.display_name || 'Member'}
                    {member.user_id === user?.id && ' (YOU)'}
                  </span>
                </div>
                {member.role === 'admin' && (
                  <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 border ${
                    isYellow ? 'border-white text-white' : 'border-black text-black'
                  }`}>
                    ADMIN
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Join Another Group */}
      <div className={`p-5 rounded-none border-2 shadow-2xl space-y-3 font-mono ${
        isYellow ? 'bg-black text-white border-black' : 'bg-white text-black border-white'
      }`}>
        <span className="text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 opacity-70">
          <LogIn className="w-3.5 h-3.5" /> JOIN VIA CODE
        </span>
        <form onSubmit={handleJoinWithCode} className="flex gap-2">
          <input
            type="text"
            placeholder="INVITE CODE..."
            value={inviteCodeInput}
            onChange={(e) => setInviteCodeInput(e.target.value)}
            className={`flex-1 font-mono font-black uppercase px-3 py-2 text-xs border-2 rounded-none focus:outline-none ${
              isYellow ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
            }`}
          />
          <button
            type="submit"
            className={`px-4 py-2 text-xs font-black uppercase border-2 rounded-none transition active:scale-95 shrink-0 ${
              isYellow ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
            }`}
          >
            JOIN
          </button>
        </form>
      </div>

      {/* Create New Group */}
      <div className={`p-5 rounded-none border-2 shadow-2xl space-y-3 font-mono ${
        isYellow ? 'bg-black text-white border-black' : 'bg-white text-black border-white'
      }`}>
        <span className="text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 opacity-70">
          <Plus className="w-3.5 h-3.5" /> CREATE NEW GROUP
        </span>
        <form onSubmit={handleCreateGroup} className="flex gap-2">
          <input
            type="text"
            placeholder="GROUP NAME..."
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            className={`flex-1 font-mono font-bold px-3 py-2 text-xs border-2 rounded-none focus:outline-none ${
              isYellow ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
            }`}
          />
          <button
            type="submit"
            className={`px-4 py-2 text-xs font-black uppercase border-2 rounded-none transition active:scale-95 shrink-0 ${
              isYellow ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
            }`}
          >
            CREATE
          </button>
        </form>
      </div>
    </div>
  );
};
