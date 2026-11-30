import React, { useState } from 'react';
import { 
  Users, 
  Copy, 
  Check, 
  Plus, 
  LogOut, 
  Share2, 
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../lib/utils';

export const GroupSettingsScreen: React.FC = () => {
  const { user } = useAuth();
  const { activeGroup, members, createGroup, joinGroup, leaveGroup } = useGroup();

  const [copied, setCopied] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const inviteLink = activeGroup
    ? `${window.location.origin}${window.location.pathname}#/join/${activeGroup.invite_code}`
    : '';

  const copyInviteLink = () => {
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    try {
      await createGroup(newGroupName, newGroupDesc);
      setShowCreateModal(false);
      setNewGroupName('');
      setNewGroupDesc('');
    } catch (err: any) {
      setActionError(err.message || 'Failed to create group');
    }
  };

  const handleJoinGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    try {
      await joinGroup(inviteCodeInput);
      setShowJoinModal(false);
      setInviteCodeInput('');
    } catch (err: any) {
      setActionError(err.message || 'Invalid invite code or already a member');
    }
  };

  const handleLeaveGroup = async () => {
    if (confirm('Are you sure you want to leave this group?')) {
      await leaveGroup();
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
            <Users className="w-6 h-6 text-primary" />
            Group Settings
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage your UNO group, share invitations, and view fellow members.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setShowJoinModal(true)}
            className="px-3.5 py-2 bg-surface-100 hover:bg-surface-200 border border-card-border rounded-xl text-xs font-semibold text-slate-200 transition"
          >
            Join Group
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-3.5 py-2 bg-primary hover:bg-primary-hover rounded-xl text-xs font-bold text-white transition flex items-center gap-1.5 shadow-md shadow-primary/20"
          >
            <Plus className="w-4 h-4" /> New Group
          </button>
        </div>
      </div>

      {actionError && (
        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs">
          {actionError}
        </div>
      )}

      {activeGroup ? (
        <>
          {/* Group Details & Invitation Card */}
          <div className="bg-card border border-card-border p-6 rounded-2xl shadow-xl space-y-6">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-black text-white">{activeGroup.name}</h2>
                <p className="text-xs text-slate-400 mt-1">
                  {activeGroup.description || 'Private UNO group'}
                </p>
                <p className="text-[11px] text-slate-500 mt-2">
                  Created {formatDate(activeGroup.created_at)}
                </p>
              </div>

              <button
                onClick={handleLeaveGroup}
                className="px-3 py-1.5 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition flex items-center gap-1.5 border border-red-500/20"
              >
                <LogOut className="w-3.5 h-3.5" /> Leave Group
              </button>
            </div>

            {/* Shareable Invite Box */}
            <div className="bg-surface-100/70 p-4 rounded-xl border border-card-border space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5 text-primary" /> Shareable Invitation
                </span>
                <span className="text-[11px] text-emerald-400 font-medium">Instant Join Enabled</span>
              </div>
              <p className="text-xs text-slate-400">
                Anyone possessing this valid invitation code or link can join immediately without administrator approval.
              </p>

              <div className="flex items-center gap-2">
                <div className="flex-1 bg-surface-200 border border-card-border rounded-xl px-3 py-2 text-xs font-mono text-purple-300 truncate">
                  {inviteLink}
                </div>
                <button
                  onClick={copyInviteLink}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy Link'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
                <span>Direct Invite Code:</span>
                <strong className="font-mono text-white bg-surface-200 px-2 py-0.5 rounded border border-card-border">
                  {activeGroup.invite_code}
                </strong>
              </div>
            </div>
          </div>

          {/* Members List */}
          <div className="bg-card border border-card-border rounded-2xl overflow-hidden shadow-xl">
            <div className="p-4 border-b border-card-border flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Group Members ({members.length})</h3>
              <span className="text-xs text-slate-400">Unique Authenticated Identities</span>
            </div>

            <div className="divide-y divide-card-border">
              {members.map(member => (
                <div key={member.id} className="p-4 flex items-center justify-between hover:bg-surface-100/30 transition">
                  <div className="flex items-center gap-3">
                    <img
                      src={member.profile?.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${member.user_id}`}
                      alt={member.profile?.display_name}
                      className="w-10 h-10 rounded-xl bg-surface-200 border border-card-border"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">
                          {member.profile?.display_name || 'Member'}
                        </span>
                        {member.user_id === user?.id && (
                          <span className="text-[10px] font-bold text-primary bg-primary/20 px-1.5 py-0.5 rounded">
                            You
                          </span>
                        )}
                        {member.role === 'admin' && (
                          <span className="text-[10px] font-bold text-amber-400 bg-amber-400/10 px-1.5 py-0.5 rounded flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3" /> Admin
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500">
                        Joined {formatDate(member.joined_at)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="bg-card border border-card-border p-8 rounded-2xl text-center">
          <p className="text-slate-400 text-sm">No group selected. Join or create one above.</p>
        </div>
      )}

      {/* Create Group Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-card-border p-6 rounded-2xl max-w-sm w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">Create New UNO Group</h3>
            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Group Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Friday Night UNO"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="w-full bg-surface-100 border border-card-border rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Description (Optional)</label>
                <input
                  type="text"
                  placeholder="Weekly friendly league"
                  value={newGroupDesc}
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                  className="w-full bg-surface-100 border border-card-border rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-primary"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2 bg-surface-100 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-bold"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Group Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-card-border p-6 rounded-2xl max-w-sm w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">Join Group via Code</h3>
            <form onSubmit={handleJoinGroup} className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Invitation Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. UNO2026"
                  value={inviteCodeInput}
                  onChange={(e) => setInviteCodeInput(e.target.value)}
                  className="w-full bg-surface-100 border border-card-border rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-primary uppercase font-mono tracking-wider"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowJoinModal(false)}
                  className="flex-1 py-2 bg-surface-100 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-bold"
                >
                  Join Group
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
