import React from 'react';
import { Flame, ShieldAlert, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGroup } from '../context/GroupContext';
import { ThemePicker } from './ThemePicker';

export const SimpleHeader: React.FC = () => {
  const { user, isMockAuth, switchMockUser, allMockUsers, signOut } = useAuth();
  const { activeGroup } = useGroup();

  return (
    <header className="bg-card border-b border-card-border px-4 py-3 sticky top-0 z-40 max-w-2xl mx-auto w-full backdrop-blur-md">
      <div className="flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-bold">
            <Flame className="w-4 h-4 text-primary-foreground font-black" />
          </div>
          <div>
            <h1 className="font-black text-sm tracking-tight text-white leading-tight">
              UNO LEAGUE
            </h1>
            <p className="text-[11px] text-slate-400 truncate max-w-[120px] sm:max-w-[160px]">
              {activeGroup?.name || 'Uno League'}
            </p>
          </div>
        </div>

        {/* Right side: Color Theme Picker + User Avatar / Sign Out */}
        <div className="flex items-center gap-2">
          <ThemePicker />

          {user && (
            <div className="flex items-center gap-1.5 pl-1">
              <img
                src={user.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.id}`}
                alt={user.display_name}
                className="w-7 h-7 rounded-full border border-card-border bg-surface-200"
              />
              <button
                onClick={() => signOut()}
                title="Sign out"
                className="p-1 text-slate-500 hover:text-red-400 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Dev role switcher */}
      {isMockAuth && (
        <div className="mt-2.5 pt-2 border-t border-card-border/50 flex items-center gap-1.5 overflow-x-auto text-[11px]">
          <span className="text-amber-400 font-semibold whitespace-nowrap flex items-center gap-1">
            <ShieldAlert className="w-3 h-3" /> Test as:
          </span>
          {allMockUsers.map(u => (
            <button
              key={u.id}
              onClick={() => switchMockUser(u.id)}
              className={`px-2 py-0.5 rounded-full whitespace-nowrap transition-colors font-medium ${
                user?.id === u.id
                  ? 'bg-primary text-primary-foreground font-bold shadow-sm'
                  : 'bg-surface-100 text-slate-300'
              }`}
            >
              {u.display_name}
            </button>
          ))}
        </div>
      )}
    </header>
  );
};
