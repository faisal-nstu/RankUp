import React, { useState } from 'react';
import { 
  Users, 
  Copy, 
  Check, 
  UserPlus, 
  Share2, 
  LogIn,
  Plus
} from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../lib/utils';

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
    setSuccessMsg('Invite link copied to clipboard! Share it with your friends.');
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
      setSuccessMsg('Successfully joined the group!');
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
      setSuccessMsg(`Created new group "${newGroupName.trim()}"!`);
      setNewGroupName('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create group.');
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-5 animate-fadeIn">
      <div>
        <h1 className="text-xl font-black text-white flex items-center gap-2">
          <Users className="w-5 h-5 text-primary" />
          Add Members & Groups
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Invite friends using a shareable link or join via an invitation code.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Shareable Invite Card */}
      {activeGroup && (
        <div className="bg-card border border-card-border p-5 rounded-2xl shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Share2 className="w-3.5 h-3.5 text-primary" /> Invite Friends to "{activeGroup.name}"
            </span>
          </div>

          <p className="text-xs text-slate-400">
            Send this link to your friends. When they open it and sign in with Google, they'll immediately join your UNO league.
          </p>

          <div className="flex items-center gap-2">
            <div className="flex-1 bg-surface-100 border border-card-border rounded-xl px-3 py-2 text-xs font-mono text-purple-300 truncate">
              {inviteLink}
            </div>
            <button
              onClick={copyInviteLink}
              className="px-3.5 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
            <span>Invite Code:</span>
            <strong className="font-mono text-white bg-surface-100 px-2 py-0.5 rounded border border-card-border">
              {activeGroup.invite_code}
            </strong>
          </div>
        </div>
      )}

      {/* Current Members List */}
      {activeGroup && (
        <div className="bg-card border border-card-border rounded-2xl overflow-hidden shadow-xl">
          <div className="p-3.5 border-b border-card-border flex items-center justify-between">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Group Members ({members.length})
            </h3>
          </div>
          <div className="divide-y divide-card-border max-h-60 overflow-y-auto">
            {members.map(member => (
              <div key={member.id} className="p-3 flex items-center justify-between hover:bg-surface-100/30 transition">
                <div className="flex items-center gap-2.5">
                  <img
                    src={member.profile?.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${member.user_id}`}
                    alt={member.profile?.display_name}
                    className="w-7 h-7 rounded-full bg-surface-200"
                  />
                  <span className="text-xs font-semibold text-slate-200">
                    {member.profile?.display_name || 'Member'}
                    {member.user_id === user?.id && ' (You)'}
                  </span>
                </div>
                {member.role === 'admin' && (
                  <span className="text-[10px] font-bold text-amber-400 bg-amber-400/10 px-1.5 py-0.2 rounded">
                    Admin
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Join Another Group via Code */}
      <div className="bg-card border border-card-border p-5 rounded-2xl shadow-xl space-y-3">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
          <LogIn className="w-3.5 h-3.5 text-primary" /> Join Group with Code
        </h3>
        <form onSubmit={handleJoinWithCode} className="flex gap-2">
          <input
            type="text"
            placeholder="Enter invite code..."
            value={inviteCodeInput}
            onChange={(e) => setInviteCodeInput(e.target.value)}
            className="flex-1 bg-surface-100 border border-card-border rounded-xl px-3 py-2 text-white text-xs uppercase font-mono tracking-wider focus:outline-none focus:border-primary"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition shrink-0"
          >
            Join
          </button>
        </form>
      </div>

      {/* Create New Group */}
      <div className="bg-card border border-card-border p-5 rounded-2xl shadow-xl space-y-3">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5 text-primary" /> Create Another Group
        </h3>
        <form onSubmit={handleCreateGroup} className="flex gap-2">
          <input
            type="text"
            placeholder="New group name..."
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            className="flex-1 bg-surface-100 border border-card-border rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-primary"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-surface-100 hover:bg-surface-200 border border-card-border text-white text-xs font-bold rounded-xl transition shrink-0"
          >
            Create
          </button>
        </form>
      </div>
    </div>
  );
};
