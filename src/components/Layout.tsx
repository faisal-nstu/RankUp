import React, { useEffect, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { NavigationBar } from './ui/NavigationBar';
import { BottomNavigation } from './ui/BottomNavigation';
import { useAuth } from '../context/AuthContext';
import { PrimaryButton } from './ui/PrimaryButton';
import { Flame, Lock, UserPlus, LogIn, User as UserIcon } from 'lucide-react';
import { PENDING_INVITE_KEY } from '../screens/JoinGroupScreen';

export const Layout: React.FC = () => {
  const { user, loading, signInWithUsername } = useAuth();
  const navigate = useNavigate();

  const [authTab, setAuthTab] = useState<'signin' | 'invite'>('signin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      const pendingCode = localStorage.getItem(PENDING_INVITE_KEY);
      if (pendingCode) {
        navigate(`/join/${pendingCode}`, { replace: true });
      }
    }
  }, [user, navigate]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await signInWithUsername(username, password);
    } catch (err: any) {
      setErrorMsg(err.message || 'Invalid username or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenInvite = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inviteCode.trim();
    if (!trimmed) {
      setErrorMsg('Please enter an invitation code.');
      return;
    }
    navigate(`/join/${encodeURIComponent(trimmed)}`);
  };

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-transparent text-deep-black font-display font-black">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-deep-black border-t-transparent animate-spin" />
          <p className="font-mono text-xs uppercase tracking-widest">LOADING RANKUP...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-transparent flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-warm-cream border-4 border-deep-black p-6 sm:p-8 shadow-brutal-lg space-y-6">
          <div className="text-center space-y-3">
            <div className="w-14 h-14 bg-deep-black text-primary mx-auto flex items-center justify-center border-2 border-deep-black shadow-brutal">
              <Flame className="w-7 h-7 fill-primary" />
            </div>

            <div>
              <h1 className="font-display font-black text-4xl uppercase tracking-tighter text-deep-black">
                RANKUP
              </h1>
              <p className="font-mono text-xs uppercase tracking-widest text-deep-black/70 mt-1">
                PRIVATE WIN TRACKER
              </p>
            </div>
          </div>

          {/* Auth Tabs: Sign In or Enter Invite Code */}
          <div className="flex border-2 border-deep-black bg-white p-1 gap-1">
            <button
              type="button"
              onClick={() => {
                setAuthTab('signin');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 font-display font-black text-xs uppercase tracking-wider transition-all ${
                authTab === 'signin'
                  ? 'bg-deep-black text-primary'
                  : 'text-deep-black hover:bg-black/5'
              }`}
            >
              SIGN IN
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('invite');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 font-display font-black text-xs uppercase tracking-wider transition-all ${
                authTab === 'invite'
                  ? 'bg-deep-black text-primary'
                  : 'text-deep-black hover:bg-black/5'
              }`}
            >
              HAVE INVITE CODE?
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 bg-deep-black text-white border-2 border-deep-black font-mono text-xs uppercase">
              ! {errorMsg}
            </div>
          )}

          {authTab === 'signin' ? (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label className="block font-mono text-[11px] font-black uppercase tracking-wider text-deep-black mb-1 flex items-center gap-1.5">
                  <UserIcon className="w-3.5 h-3.5" /> USERNAME
                </label>
                <input
                  type="text"
                  required
                  autoCapitalize="none"
                  autoCorrect="off"
                  placeholder="e.g. alex"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full p-3 border-2 border-deep-black bg-white font-mono text-sm text-deep-black shadow-brutal-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] font-black uppercase tracking-wider text-deep-black mb-1 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" /> PASSWORD
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full p-3 border-2 border-deep-black bg-white font-mono text-sm text-deep-black shadow-brutal-sm focus:outline-none"
                />
              </div>

              <PrimaryButton type="submit" disabled={submitting}>
                <LogIn className="w-4 h-4" />
                <span>{submitting ? 'SIGNING IN...' : 'SIGN IN'}</span>
              </PrimaryButton>
            </form>
          ) : (
            <form onSubmit={handleOpenInvite} className="space-y-4">
              <p className="font-mono text-xs text-deep-black/80 leading-relaxed">
                Enter the invitation code shared by the admin to set your password and join the group.
              </p>

              <div>
                <label className="block font-mono text-[11px] font-black uppercase tracking-wider text-deep-black mb-1 flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5" /> INVITATION CODE
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. UNO2026XYZ"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  className="w-full p-3 border-2 border-deep-black bg-white font-mono font-black uppercase text-sm text-deep-black shadow-brutal-sm focus:outline-none"
                />
              </div>

              <PrimaryButton type="submit">
                <span>CONTINUE TO SET PASSWORD →</span>
              </PrimaryButton>
            </form>
          )}

          <p className="font-mono text-[10px] uppercase tracking-wider text-deep-black/60 pt-2 border-t-2 border-deep-black/20 text-center">
            INVITE-ONLY ACCESS • STRICT PEER APPROVAL
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-deep-black">
      <NavigationBar />
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-6 pb-24 md:pb-12">
        <Outlet />
      </main>
      <div className="md:hidden">
        <BottomNavigation />
      </div>
    </div>
  );
};
