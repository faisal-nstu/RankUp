import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Users, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';

export const JoinGroupScreen: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { joinGroup } = useGroup();

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const handleJoin = async () => {
      if (!code) {
        setErrorMsg('No invitation code provided in the link.');
        setLoading(false);
        return;
      }

      if (!user) {
        // Wait until user signs in
        setLoading(false);
        return;
      }

      try {
        await joinGroup(code);
        setSuccess(true);
        setTimeout(() => {
          navigate('/');
        }, 1500);
      } catch (err: any) {
        setErrorMsg(err.message || 'Invalid or expired invitation link.');
      } finally {
        setLoading(false);
      }
    };

    handleJoin();
  }, [code, user, joinGroup, navigate]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="bg-card border border-card-border p-8 rounded-2xl max-w-md w-full text-center space-y-4 shadow-2xl">
        <div className="w-14 h-14 rounded-2xl bg-primary/20 text-primary flex items-center justify-center mx-auto">
          <Users className="w-7 h-7" />
        </div>

        <h2 className="text-xl font-black text-white">Group Invitation</h2>

        {loading ? (
          <div className="py-6 space-y-3">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-400">Verifying invitation code {code}...</p>
          </div>
        ) : success ? (
          <div className="py-4 space-y-2 text-emerald-400">
            <CheckCircle2 className="w-10 h-10 mx-auto" />
            <p className="font-bold text-sm">Successfully joined the group!</p>
            <p className="text-xs text-slate-400">Redirecting to leaderboard dashboard...</p>
          </div>
        ) : errorMsg ? (
          <div className="py-4 space-y-3">
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              onClick={() => navigate('/')}
              className="px-4 py-2 bg-surface-100 hover:bg-surface-200 text-white rounded-xl text-xs font-semibold"
            >
              Go to Home
            </button>
          </div>
        ) : !user ? (
          <div className="py-4 space-y-3">
            <p className="text-xs text-slate-400">
              Please sign in with your Google account to accept this invitation.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
};
