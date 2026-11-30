import React from 'react';
import { Outlet } from 'react-router-dom';
import { NavigationBar } from './ui/NavigationBar';
import { BottomNavigation } from './ui/BottomNavigation';
import { useAuth } from '../context/AuthContext';
import { PrimaryButton } from './ui/PrimaryButton';
import { Flame, LogIn } from 'lucide-react';

export const Layout: React.FC = () => {
  const { user, loading, signInWithGoogle } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-primary text-deep-black font-display font-black">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-deep-black border-t-transparent animate-spin" />
          <p className="font-mono text-xs uppercase tracking-widest">LOADING UNO LEAGUE...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-primary flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-warm-cream border-4 border-deep-black p-8 shadow-brutal-lg text-center space-y-6">
          <div className="w-16 h-16 bg-deep-black text-primary mx-auto flex items-center justify-center border-2 border-deep-black shadow-brutal">
            <Flame className="w-8 h-8 fill-primary" />
          </div>

          <div>
            <h1 className="font-display font-black text-4xl uppercase tracking-tighter text-deep-black">
              UNO LEAGUE
            </h1>
            <p className="font-mono text-xs uppercase tracking-widest text-deep-black/70 mt-1">
              THE BRUTALIST UNO SCOREBOARD
            </p>
          </div>

          <p className="text-sm font-medium text-deep-black/80 leading-relaxed">
            Record session match wins, vote on peer submissions, and track the cumulative all-time rankings with your friends.
          </p>

          <PrimaryButton onClick={() => signInWithGoogle()}>
            <LogIn className="w-4 h-4" />
            <span>SIGN IN WITH GOOGLE</span>
          </PrimaryButton>

          <p className="font-mono text-[10px] uppercase tracking-wider text-deep-black/60 pt-2 border-t-2 border-deep-black/20">
            PRIVATE GROUPS • STRICT PEER MAJORITY APPROVAL • ZERO SAAS FLUFF
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-primary text-deep-black">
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
