import React, { useState } from 'react';
import { 
  Users, 
  Copy, 
  Check, 
  Share2, 
  LogIn,
  Plus
} from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';

export const AddMembersScreen: React.FC = () => {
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
    setSuccessMsg('Invite link copied! Share it with your friends.');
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
      setSuccessMsg('Joined group!');
      setInviteCodeInput('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Invalid invite code or already a member.');
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await createGroup(newGroupName.trim(), '');
      setSuccessMsg(`Created "${newGroupName.trim()}"!`);
      setNewGroupName('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create group.');
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-4 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-black text-black uppercase tracking-tight flex items-center gap-2">
          <Users className="w-6 h-6 text-black" />
          Add Members
        </h1>
        <p className="text-xs font-semibold text-black/70 mt-0.5">
          Invite friends via link or join with an invitation code.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 bg-black text-white rounded-2xl text-xs border-2 border-black">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="p-3 bg-black text-white rounded-2xl text-xs flex items-center gap-2 border-2 border-black">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Shareable Invite Card */}
      {activeGroup && (
        <div className="bg-black text-white p-5 rounded-[28px] shadow-2xl space-y-3.5 border-2 border-black">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-white/70 flex items-center gap-1.5">
              <Share2 className="w-3.5 h-3.5" /> Shareable Invite Link
            </span>
          </div>

          <p className="text-xs text-white/80 font-medium leading-relaxed">
            Send this link to your friends. When they open it, they'll immediately join your UNO league.
          </p>

          <div className="flex items-center gap-2">
            <div className="flex-1 bg-white/10 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white truncate">
              {inviteLink}
            </div>
            <button
              onClick={copyInviteLink}
              className="px-4 py-2 bg-white text-black text-xs font-black rounded-xl transition active:scale-95 shrink-0"
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-white/70 pt-1">
            <span>Direct Code:</span>
            <strong className="font-mono text-white bg-white/15 px-2 py-0.5 rounded">
              {activeGroup.invite_code}
            </strong>
          </div>
        </div>
      )}

      {/* Current Members List */}
      {activeGroup && (
        <div className="bg-black text-white rounded-[28px] overflow-hidden shadow-2xl border-2 border-black">
          <div className="p-4 border-b border-white/15 flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Group Members ({members.length})
            </h3>
          </div>
          <div className="divide-y divide-white/10 max-h-56 overflow-y-auto">
            {members.map(member => (
              <div key={member.id} className="p-3.5 px-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={member.profile?.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${member.user_id}`}
                    alt={member.profile?.display_name}
                    className="w-8 h-8 rounded-full border border-white/30 bg-white"
                  />
                  <span className="text-sm font-bold text-white">
                    {member.profile?.display_name || 'Member'}
                    {member.user_id === user?.id && ' (You)'}
                  </span>
                </div>
                {member.role === 'admin' && (
                  <span className="text-[10px] font-black uppercase bg-white text-black px-2 py-0.5 rounded-full">
                    Admin
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Join Another Group via Code */}
      <div className="bg-black text-white p-5 rounded-[28px] shadow-2xl space-y-3 border-2 border-black">
        <h3 className="text-xs font-black uppercase tracking-wider text-white/70 flex items-center gap-1.5">
          <LogIn className="w-3.5 h-3.5" /> Join with Code
        </h3>
        <form onSubmit={handleJoinWithCode} className="flex gap-2">
          <input
            type="text"
            placeholder="INVITE CODE..."
            value={inviteCodeInput}
            onChange={(e) => setInviteCodeInput(e.target.value)}
            className="flex-1 bg-white text-black font-black uppercase rounded-xl px-3 py-2 text-xs tracking-wider focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-white text-black text-xs font-black rounded-xl transition active:scale-95 shrink-0"
          >
            Join
          </button>
        </form>
      </div>

      {/* Create New Group */}
      <div className="bg-black text-white p-5 rounded-[28px] shadow-2xl space-y-3 border-2 border-black">
        <h3 className="text-xs font-black uppercase tracking-wider text-white/70 flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Create New Group
        </h3>
        <form onSubmit={handleCreateGroup} className="flex gap-2">
          <input
            type="text"
            placeholder="Group name..."
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            className="flex-1 bg-white text-black font-bold rounded-xl px-3 py-2 text-xs focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-white text-black text-xs font-black rounded-xl transition active:scale-95 shrink-0"
          >
            Create
          </button>
        </form>
      </div>
    </div>
  );
};
