import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, Lock, User as UserIcon, AtSign } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { PrimaryButton } from '../components/ui/PrimaryButton';

export const PENDING_INVITE_KEY = 'uno_league_pending_invite';

export const JoinGroupScreen: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, signInWithUsername, signUpWithUsername } = useAuth();
  const { verifyInviteCode, getInviteCircleName, joinCircleByInvite } = useGroup();

  const prefilledName = searchParams.get('name') || '';
  const prefilledUsername = searchParams.get('username') || '';

  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [inviteCircleName, setInviteCircleName] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState(prefilledName);
  const [username, setUsername] = useState(prefilledUsername);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [checkingCode, setCheckingCode] = useState(true);
  const [isCodeValid, setIsCodeValid] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const hasFinalizedRef = useRef(false);

  useEffect(() => {
    let active = true;
    const checkCode = async () => {
      if (!code) {
        setIsCodeValid(false);
        setCheckingCode(false);
        return;
      }
      setCheckingCode(true);
      try {
        const valid = await verifyInviteCode(code);
        const circleName = valid ? await getInviteCircleName(code) : null;
        if (active) {
          setIsCodeValid(valid);
          setInviteCircleName(circleName);
          if (!valid) {
            setErrorMsg('Invalid or expired invitation code.');
          }
        }
      } catch (err: any) {
        if (active) {
          setIsCodeValid(false);
          setErrorMsg(err?.message || 'Could not verify invitation code.');
        }
      } finally {
        if (active) setCheckingCode(false);
      }
    };
    checkCode();
    return () => {
      active = false;
    };
  }, [code, verifyInviteCode, getInviteCircleName]);

  useEffect(() => {
    if (!user || !isCodeValid || success || !code || hasFinalizedRef.current) return;
    hasFinalizedRef.current = true;

    const finalizeJoin = async () => {
      try {
        await joinCircleByInvite(code);
      } catch (err) {
        console.error('Could not join circle by invite:', err);
      } finally {
        localStorage.removeItem(PENDING_INVITE_KEY);
        setSuccess(true);
      }
    };
    finalizeJoin();
  }, [user, isCodeValid, success, code, joinCircleByInvite]);

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => {
      navigate('/', { replace: true });
    }, 1000);
    return () => clearTimeout(timer);
  }, [success, navigate]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !isCodeValid) {
      setErrorMsg('Invalid invitation code.');
      return;
    }

    setErrorMsg(null);

    if (mode === 'signup') {
      if (!displayName.trim()) {
        setErrorMsg('Please enter your name.');
        return;
      }
      if (!username.trim()) {
        setErrorMsg('Please enter a username.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        await signUpWithUsername(username, password, displayName);
      } else {
        await signInWithUsername(username, password);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-warm-cream border-4 border-deep-black p-6 sm:p-8 shadow-brutal-lg space-y-6">
        {/* Header */}
        <div className="border-b-4 border-deep-black pb-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-black uppercase tracking-widest text-deep-black/60">
              {inviteCircleName ? `CIRCLE INVITATION • ${inviteCircleName}` : 'APP INVITATION'}
            </p>
            <h1 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tighter text-deep-black">
              {inviteCircleName ? `JOIN ${inviteCircleName}` : 'JOIN RANKUP'}
            </h1>
          </div>
          {code && (
            <span className="font-mono text-xs font-black uppercase bg-deep-black text-primary px-2.5 py-1 border-2 border-deep-black shadow-brutal-sm">
              {code}
            </span>
          )}
        </div>

        {checkingCode ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-10 h-10 border-4 border-deep-black border-t-transparent animate-spin mx-auto" />
            <p className="font-mono text-xs uppercase tracking-wider text-deep-black/70">
              VERIFYING INVITATION...
            </p>
          </div>
        ) : !code || !isCodeValid ? (
          <div className="space-y-4 text-center py-4">
            <AlertTriangle className="w-10 h-10 text-deep-black mx-auto" />
            <p className="font-mono text-xs uppercase text-deep-black/80">
              {errorMsg || 'Invalid or missing invitation code.'}
            </p>
            <Link to="/" className="block">
              <PrimaryButton>GO TO SIGN IN</PrimaryButton>
            </Link>
          </div>
        ) : success ? (
          <div className="py-6 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-status-approved mx-auto" />
            <div>
              <h2 className="font-display font-black text-2xl uppercase text-deep-black">
                YOU'RE IN!
              </h2>
              <p className="font-mono text-xs uppercase text-deep-black/70 mt-1">
                Redirecting to leaderboard...
              </p>
            </div>
            <Link to="/" className="block">
              <PrimaryButton>GO TO LEADERBOARD →</PrimaryButton>
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Mode Switch Tabs */}
            <div className="flex border-2 border-deep-black bg-white p-1 gap-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMsg(null);
                }}
                className={`flex-1 py-2 font-display font-black text-xs uppercase tracking-wider transition-all ${
                  mode === 'signup'
                    ? 'bg-deep-black text-primary'
                    : 'text-deep-black hover:bg-black/5'
                }`}
              >
                SET PASSWORD
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMsg(null);
                }}
                className={`flex-1 py-2 font-display font-black text-xs uppercase tracking-wider transition-all ${
                  mode === 'signin'
                    ? 'bg-deep-black text-primary'
                    : 'text-deep-black hover:bg-black/5'
                }`}
              >
                EXISTING ACCOUNT
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 bg-deep-black text-white border-2 border-deep-black font-mono text-xs uppercase">
                ! {errorMsg}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label className="block font-mono text-[11px] font-black uppercase tracking-wider text-deep-black mb-1 flex items-center gap-1.5">
                    <UserIcon className="w-3.5 h-3.5" /> NAME
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahim"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full p-3 border-2 border-deep-black bg-white font-display font-bold text-sm text-deep-black shadow-brutal-sm focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block font-mono text-[11px] font-black uppercase tracking-wider text-deep-black mb-1 flex items-center gap-1.5">
                  <AtSign className="w-3.5 h-3.5" /> USERNAME
                </label>
                <input
                  type="text"
                  required
                  autoCapitalize="none"
                  autoCorrect="off"
                  placeholder="e.g. rahim"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full p-3 border-2 border-deep-black bg-white font-mono text-sm text-deep-black shadow-brutal-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] font-black uppercase tracking-wider text-deep-black mb-1 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" /> {mode === 'signup' ? 'SET PASSWORD' : 'PASSWORD'}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Min. 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full p-3 border-2 border-deep-black bg-white font-mono text-sm text-deep-black shadow-brutal-sm focus:outline-none"
                />
              </div>

              {mode === 'signup' && (
                <div>
                  <label className="block font-mono text-[11px] font-black uppercase tracking-wider text-deep-black mb-1 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" /> CONFIRM PASSWORD
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full p-3 border-2 border-deep-black bg-white font-mono text-sm text-deep-black shadow-brutal-sm focus:outline-none"
                  />
                </div>
              )}

              <PrimaryButton type="submit" disabled={loading}>
                {loading
                  ? 'PROCESSING...'
                  : mode === 'signup'
                  ? 'SET PASSWORD & JOIN'
                  : 'SIGN IN & JOIN'}
              </PrimaryButton>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
