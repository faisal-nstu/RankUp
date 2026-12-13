import React, { useState } from 'react';
import { Check, Plus, Gamepad2, RefreshCw, KeyRound, Copy, Users, UserMinus, UserPlus } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../lib/utils';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { PlayerAvatar } from '../components/ui/PlayerAvatar';

export const EditorialAddMembersScreen: React.FC = () => {
  const { user, isSuperAdmin, createPasswordResetCode } = useAuth();
  const {
    activeCircle,
    addCircleMember,
    removeCircleMember,
    games,
    allPlayers,
    players,
    inviteCode,
    createGame,
    regenerateInviteCode,
    regenerateCircleInvite,
  } = useGroup();

  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [generatingResetFor, setGeneratingResetFor] = useState<string | null>(null);
  const [activeReset, setActiveReset] = useState<{
    userId: string;
    displayName: string;
    username: string;
    code: string;
    link: string;
  } | null>(null);
  const [friendName, setFriendName] = useState('');
  const [friendUsername, setFriendUsername] = useState('');
  const [newGameName, setNewGameName] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const effectiveInviteCode = activeCircle?.invite_code || inviteCode;

  const buildInviteLink = () => {
    if (!effectiveInviteCode) return '';
    const params = new URLSearchParams();
    if (friendName.trim()) params.set('name', friendName.trim());
    if (friendUsername.trim()) params.set('username', friendUsername.trim().toLowerCase());
    const qs = params.toString();
    return `${window.location.origin}${window.location.pathname}#/join/${effectiveInviteCode}${qs ? `?${qs}` : ''}`;
  };

  const inviteLink = buildInviteLink();

  const copyInviteLink = () => {
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setSuccessMsg(
      activeCircle
        ? `${activeCircle.name} INVITATION LINK COPIED TO CLIPBOARD`
        : 'INVITATION LINK COPIED TO CLIPBOARD'
    );
    setTimeout(() => {
      setCopied(false);
      setSuccessMsg(null);
    }, 2500);
  };

  const handleRegenerateCode = async () => {
    setRegenerating(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const newCode = activeCircle
        ? await regenerateCircleInvite(activeCircle.id)
        : await regenerateInviteCode();
      setSuccessMsg(`GENERATED NEW INVITE CODE: ${newCode}`);
    } catch (err: any) {
      setErrorMsg(err.message || 'FAILED TO REGENERATE CODE');
    } finally {
      setRegenerating(false);
    }
  };

  const handleCreateGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGameName.trim()) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await createGame(newGameName.trim().toUpperCase());
      setSuccessMsg(`ADDED GAME "${newGameName.trim().toUpperCase()}"`);
      setNewGameName('');
    } catch (err: any) {
      setErrorMsg(err.message || 'FAILED TO ADD GAME');
    }
  };

  const handleGenerateResetCode = async (playerId: string, displayName: string, email: string | null) => {
    setGeneratingResetFor(playerId);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const code = await createPasswordResetCode(playerId);
      const uname = (email?.split('@')[0] || displayName).toLowerCase();
      const params = new URLSearchParams({ username: uname, code });
      const link = `${window.location.origin}${window.location.pathname}#/reset-password?${params.toString()}`;
      setActiveReset({
        userId: playerId,
        displayName,
        username: uname,
        code,
        link,
      });
      setSuccessMsg(`GENERATED 24H RESET CODE FOR ${displayName.toUpperCase()}`);
    } catch (err: any) {
      setErrorMsg(err.message || 'FAILED TO GENERATE RESET CODE');
    } finally {
      setGeneratingResetFor(null);
    }
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setSuccessMsg(`${label} COPIED TO CLIPBOARD`);
    setTimeout(() => setSuccessMsg(null), 2500);
  };

  const handleToggleCircleMember = async (playerId: string, displayName: string, isMember: boolean) => {
    if (!activeCircle) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      if (isMember) {
        await removeCircleMember(activeCircle.id, playerId);
        setSuccessMsg(`REMOVED ${displayName.toUpperCase()} FROM ${activeCircle.name}`);
      } else {
        await addCircleMember(activeCircle.id, playerId);
        setSuccessMsg(`ADDED ${displayName.toUpperCase()} TO ${activeCircle.name}`);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'FAILED TO UPDATE CIRCLE MEMBERSHIP');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
      {/* Editorial Header */}
      <div className="border-b-4 border-deep-black pb-3">
        <p className="font-mono text-xs uppercase tracking-widest text-deep-black/60 font-bold">
          APP ROSTER & GAMES
        </p>
        <h1 className="font-display font-black text-4xl sm:text-5xl uppercase tracking-tighter text-deep-black">
          PLAYERS &amp; GAMES
        </h1>
        <p className="font-mono text-xs uppercase tracking-wider text-deep-black/80 mt-1">
          Invite friends to join the app and manage available games.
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
      <div className="border-4 border-deep-black bg-warm-cream p-6 shadow-brutal-lg space-y-4">
        <div className="flex items-center justify-between border-b-2 border-deep-black pb-2">
          <div>
            <span className="font-mono text-[10px] font-black uppercase text-deep-black/60">
              {activeCircle ? `CIRCLE INVITATION • ${activeCircle.name}` : 'APP-WIDE INVITATION'}
            </span>
            <h2 className="font-display font-black text-xl uppercase tracking-tight">
              {activeCircle ? `INVITE TO ${activeCircle.name}` : 'INVITE NEW PLAYER'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-black uppercase bg-primary px-2.5 py-1 border border-deep-black shadow-brutal-sm">
              CODE: {effectiveInviteCode}
            </span>
            <button
              type="button"
              onClick={handleRegenerateCode}
              disabled={regenerating}
              title="Generate a new invite code"
              className="p-1.5 bg-white hover:bg-deep-black hover:text-primary border border-deep-black shadow-brutal-sm cursor-pointer transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <p className="font-mono text-xs uppercase text-deep-black/80 leading-relaxed">
          {activeCircle
            ? `Send this URL to a friend. They can open it, set a password (or sign in), and join ${activeCircle.name} immediately.`
            : 'Send this URL to your friend. They can open it, enter their name & username, set a password, and join immediately.'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-mono text-[10px] font-black uppercase tracking-wider text-deep-black/70 mb-1">
              OPTIONAL: PRE-FILL NAME
            </label>
            <input
              type="text"
              placeholder="e.g. Rahim"
              value={friendName}
              onChange={(e) => setFriendName(e.target.value)}
              className="w-full border-2 border-deep-black bg-white px-3 py-2 font-display font-bold text-xs text-deep-black shadow-brutal-sm focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] font-black uppercase tracking-wider text-deep-black/70 mb-1">
              OPTIONAL: PRE-FILL USERNAME
            </label>
            <input
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              placeholder="e.g. rahim"
              value={friendUsername}
              onChange={(e) => setFriendUsername(e.target.value)}
              className="w-full border-2 border-deep-black bg-white px-3 py-2 font-mono text-xs text-deep-black shadow-brutal-sm focus:outline-none"
            />
          </div>
        </div>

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

      {/* Games List + Add Game */}
      <div className="border-4 border-deep-black bg-warm-cream p-6 shadow-brutal-lg space-y-4">
        <div className="flex items-center justify-between border-b-2 border-deep-black pb-2">
          <h3 className="font-display font-black text-xl uppercase tracking-tight flex items-center gap-2">
            <Gamepad2 className="w-5 h-5" /> GAMES ({games.length})
          </h3>
        </div>

        <div className="flex flex-wrap gap-2">
          {games.map(g => (
            <span
              key={g.id}
              className="px-4 py-2 border-2 border-deep-black bg-deep-black text-primary font-display font-black text-sm uppercase tracking-wider shadow-brutal-sm"
            >
              {g.name}
            </span>
          ))}
        </div>

        <form onSubmit={handleCreateGame} className="flex flex-col sm:flex-row gap-2 pt-2">
          <input
            type="text"
            placeholder="NEW GAME NAME (e.g. CHESS, FIFA)..."
            value={newGameName}
            onChange={(e) => setNewGameName(e.target.value)}
            className="flex-1 font-display font-bold p-3 text-xs border-2 border-deep-black bg-white shadow-brutal-sm focus:outline-none uppercase"
          />
          <PrimaryButton type="submit" variant="black" className="sm:w-auto py-3 px-6 text-xs">
            <Plus className="w-4 h-4" /> ADD GAME
          </PrimaryButton>
        </form>
      </div>

      {/* Players Directory & Circle Membership */}
      <div className="border-4 border-deep-black bg-warm-cream shadow-brutal-lg overflow-hidden">
        <div className="p-4 sm:p-5 border-b-4 border-deep-black bg-primary flex items-center justify-between gap-2">
          <h3 className="font-display font-black text-xl uppercase tracking-tight text-deep-black flex items-center gap-2">
            <Users className="w-5 h-5" />
            <span>PLAYERS ({allPlayers.length})</span>
          </h3>
          {activeCircle && (
            <span className="font-mono text-[10px] font-black uppercase bg-deep-black text-primary px-2.5 py-1 border border-deep-black">
              CIRCLE: {activeCircle.name} ({players.length})
            </span>
          )}
        </div>

        {isSuperAdmin && activeReset && (
          <div className="p-4 sm:p-5 border-b-4 border-deep-black bg-white space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] font-black uppercase tracking-wider text-deep-black/60">
                  ONE-TIME RESET CODE (EXPIRES IN 24H)
                </p>
                <p className="font-display font-black text-base uppercase text-deep-black">
                  {activeReset.displayName} (@{activeReset.username})
                </p>
              </div>
              <span className="font-mono text-sm font-black uppercase bg-primary text-deep-black px-3 py-1 border-2 border-deep-black shadow-brutal-sm">
                {activeReset.code}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => copyText(activeReset.code, 'RESET CODE')}
                className="py-2 px-3 bg-deep-black text-primary hover:bg-neutral-900 border-2 border-deep-black font-display font-black text-xs uppercase tracking-wider shadow-brutal-sm cursor-pointer inline-flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" /> COPY CODE
              </button>
              <button
                type="button"
                onClick={() => copyText(activeReset.link, 'RESET LINK')}
                className="py-2 px-3 bg-warm-cream text-deep-black hover:bg-primary border-2 border-deep-black font-display font-black text-xs uppercase tracking-wider shadow-brutal-sm cursor-pointer inline-flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" /> COPY RESET LINK
              </button>
              <button
                type="button"
                onClick={() => setActiveReset(null)}
                className="py-2 px-3 bg-white text-deep-black/70 hover:text-deep-black border-2 border-deep-black font-mono font-black text-xs uppercase cursor-pointer ml-auto"
              >
                DISMISS
              </button>
            </div>
          </div>
        )}

        <div className="divide-y-2 divide-deep-black">
          {allPlayers.map(player => {
            const isInActiveCircle = activeCircle
              ? (activeCircle.member_ids || []).includes(player.id)
              : true;
            return (
              <div
                key={player.id}
                className="p-4 px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-white transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PlayerAvatar
                    displayName={player.display_name}
                    avatarUrl={player.avatar_url}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <span className="font-display font-black text-base uppercase text-deep-black">
                      {player.display_name}
                    </span>
                    {player.id === user?.id && (
                      <span className="ml-2 font-mono text-[9px] font-black uppercase bg-primary text-deep-black px-1.5 py-0.5 border border-deep-black">
                        YOU
                      </span>
                    )}
                    <p className="font-mono text-[10px] uppercase text-deep-black/60 truncate">
                      @{player.email?.split('@')[0] || 'player'} • JOINED {formatDate(player.created_at)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 sm:shrink-0 pl-11 sm:pl-0">
                  {activeCircle && player.id !== user?.id && (
                    <button
                      type="button"
                      onClick={() => handleToggleCircleMember(player.id, player.display_name, isInActiveCircle)}
                      title={isInActiveCircle ? `Remove from ${activeCircle.name}` : `Add to ${activeCircle.name}`}
                      className={`py-1.5 px-2.5 border-2 border-deep-black font-mono text-[10px] font-black uppercase tracking-wider shadow-brutal-sm cursor-pointer transition inline-flex items-center gap-1 ${
                        isInActiveCircle
                          ? 'bg-deep-black text-primary hover:bg-neutral-800'
                          : 'bg-white text-deep-black hover:bg-primary'
                      }`}
                    >
                      {isInActiveCircle ? (
                        <>
                          <UserMinus className="w-3 h-3" />
                          <span>IN CIRCLE</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3 h-3" />
                          <span>ADD</span>
                        </>
                      )}
                    </button>
                  )}
                  {isSuperAdmin && (
                    <button
                      type="button"
                      disabled={generatingResetFor === player.id}
                      onClick={() => handleGenerateResetCode(player.id, player.display_name, player.email)}
                      title="Generate one-time password reset code"
                      className="py-1.5 px-3 bg-white hover:bg-deep-black hover:text-primary border-2 border-deep-black font-mono text-[10px] font-black uppercase tracking-wider shadow-brutal-sm cursor-pointer transition inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <KeyRound className="w-3 h-3" />
                      <span>{generatingResetFor === player.id ? 'GENERATING...' : 'RESET PW'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
