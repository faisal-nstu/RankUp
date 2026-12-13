import React, { useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, KeyRound, Lock, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PrimaryButton } from '../components/ui/PrimaryButton';

export const ResetPasswordScreen: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { resetPasswordWithCode } = useAuth();

  const [username, setUsername] = useState(searchParams.get('username') || '');
  const [code, setCode] = useState(searchParams.get('code') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (newPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await resetPasswordWithCode(username, code, newPassword);
      setSuccess(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-warm-cream border-4 border-deep-black p-6 sm:p-8 shadow-brutal-lg space-y-6">
        <div className="border-b-4 border-deep-black pb-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-black uppercase tracking-widest text-deep-black/60">
              ACCOUNT RECOVERY
            </p>
            <h1 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tighter text-deep-black">
              RESET PASSWORD
            </h1>
          </div>
          <div className="w-10 h-10 bg-deep-black text-primary flex items-center justify-center border-2 border-deep-black shadow-brutal-sm">
            <KeyRound className="w-5 h-5" />
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 bg-deep-black text-white border-2 border-deep-black font-mono text-xs uppercase">
            ! {errorMsg}
          </div>
        )}

        {success ? (
          <div className="space-y-4 text-center py-4">
            <CheckCircle2 className="w-12 h-12 text-deep-black mx-auto" />
            <h2 className="font-display font-black text-xl uppercase text-deep-black">
              PASSWORD UPDATED
            </h2>
            <p className="font-mono text-xs text-deep-black/80">
              Your password has been reset. You can now sign in with your new password.
            </p>
            <PrimaryButton type="button" onClick={() => navigate('/', { replace: true })}>
              <span>GO TO SIGN IN →</span>
            </PrimaryButton>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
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
                <KeyRound className="w-3.5 h-3.5" /> ONE-TIME RESET CODE
              </label>
              <input
                type="text"
                required
                autoCapitalize="characters"
                autoCorrect="off"
                placeholder="e.g. A1B2C3D4"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full p-3 border-2 border-deep-black bg-white font-mono font-black uppercase text-sm text-deep-black shadow-brutal-sm focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] font-black uppercase tracking-wider text-deep-black mb-1 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" /> NEW PASSWORD
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="At least 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full p-3 border-2 border-deep-black bg-white font-mono text-sm text-deep-black shadow-brutal-sm focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] font-black uppercase tracking-wider text-deep-black mb-1 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" /> CONFIRM NEW PASSWORD
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full p-3 border-2 border-deep-black bg-white font-mono text-sm text-deep-black shadow-brutal-sm focus:outline-none"
              />
            </div>

            <PrimaryButton type="submit" disabled={submitting}>
              <span>{submitting ? 'UPDATING PASSWORD...' : 'SET NEW PASSWORD'}</span>
            </PrimaryButton>
          </form>
        )}

        <div className="pt-2 border-t-2 border-deep-black/20 text-center">
          <Link
            to="/"
            className="font-mono text-[11px] font-black uppercase tracking-wider text-deep-black hover:underline"
          >
            ← BACK TO SIGN IN
          </Link>
        </div>
      </div>
    </div>
  );
};
