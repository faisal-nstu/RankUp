import React from 'react';
import { Outlet } from 'react-router-dom';
import { SimpleHeader } from './SimpleHeader';
import { SimpleBottomNav } from './SimpleBottomNav';
import { useAuth } from '../context/AuthContext';
import { LogIn, Sparkles } from 'lucide-react';

export const Layout: React.FC = () => {
  const { user, loading, signInWithGoogle } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background text-slate-300">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-medium tracking-wide">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-sm bg-card border border-card-border p-6 rounded-2xl shadow-2xl text-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-primary to-purple-400 mx-auto mb-4 flex items-center justify-center shadow-lg shadow-primary/30">
            <Sparkles className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-xl font-black text-white mb-1">UNO LEAGUE</h1>
          <p className="text-slate-400 text-xs mb-6">
            Shared leaderboard and session-based win tracker.
          </p>

          <button
            onClick={() => signInWithGoogle()}
            className="w-full py-3 px-4 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl flex items-center justify-center gap-2.5 shadow-lg shadow-primary/25 transition-all text-sm active:scale-95"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign in with Google</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SimpleHeader />
      <main className="flex-1 p-4 pb-24 max-w-2xl w-full mx-auto">
        <Outlet />
      </main>
      <SimpleBottomNav />
    </div>
  );
};
