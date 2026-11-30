import React from 'react';
import { Flame, ShieldAlert, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGroup } from '../context/GroupContext';

export const SimpleHeader: React.FC = () => {
  const { user, isMockAuth, switchMockUser, allMockUsers, signOut } = useAuth();
  const { activeGroup } = useGroup();

  return (
    <header className="bg-card border-b border-card-border px-4 py-3 sticky top-0 z-40 max-w-2xl mx-auto w-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary to-purple-400 flex items-center justify-center shadow-md shadow-primary/20">
            <Flame className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="font-extrabold text-sm tracking-tight text-white leading-tight">
              UNO LEAGUE
            </h1>
            <p className="text-[11px] text-slate-400 truncate max-w-[160px]">
              {activeGroup?.name || 'Uno League'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-300 hidden sm:inline">
                {user.display_name}
              </span>
              <img
                src={user.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.id}`}
                alt={user.display_name}
                className="w-7 h-7 rounded-full border border-card-border bg-surface-200"
              />
              <button
                onClick={() => signOut()}
                title="Sign out"
                className="p-1 text-slate-500 hover:text-red-400 transition ml-1"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Dev role switcher */}
      {isMockAuth && (
        <div className="mt-2 pt-2 border-t border-card-border/50 flex items-center gap-1.5 overflow-x-auto text-[11px]">
          <span className="text-amber-400 font-semibold whitespace-nowrap flex items-center gap-1">
            <ShieldAlert className="w-3 h-3" /> Test as:
          </span>
          {allMockUsers.map(u => (
            <button
              key={u.id}
              onClick={() => switchMockUser(u.id)}
              className={`px-2 py-0.5 rounded-full whitespace-nowrap transition-colors ${
                user?.id === u.id
                  ? 'bg-primary text-white font-semibold'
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
