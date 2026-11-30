import React from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGroup } from '../context/GroupContext';
import { ThemeToggle } from './ThemeToggle';
import { useTheme } from '../context/ThemeContext';

export const SimpleHeader: React.FC = () => {
  const { user, isMockAuth, switchMockUser, allMockUsers, signOut } = useAuth();
  const { activeGroup } = useGroup();
  const { themeConfig } = useTheme();

  return (
    <header className="px-4 pt-4 pb-2 max-w-md mx-auto w-full" style={{ color: themeConfig.screenText }}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center justify-between sm:justify-start gap-3">
          <div>
            <h1 className="font-black text-xl tracking-tighter uppercase leading-none">
              UNO LEAGUE
            </h1>
            <p className="text-[10px] font-black uppercase tracking-widest mt-0.5 opacity-70">
              {activeGroup?.name || 'Uno League'}
            </p>
          </div>

          {user && (
            <div className="flex items-center gap-1.5 sm:hidden">
              <img
                src={user.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.id}`}
                alt={user.display_name}
                className="w-7 h-7 rounded-none border-2 border-current object-cover bg-white"
              />
              <button
                onClick={() => signOut()}
                title="Sign out"
                className="p-1 opacity-70 hover:opacity-100 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Right side: Scheme Picker & desktop user avatar */}
        <div className="flex items-center justify-between sm:justify-end gap-2 overflow-x-auto pb-1 sm:pb-0">
          <ThemeToggle />

          {user && (
            <div className="hidden sm:flex items-center gap-1.5 pl-1">
              <img
                src={user.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.id}`}
                alt={user.display_name}
                className="w-7 h-7 rounded-none border-2 border-current object-cover bg-white"
              />
              <button
                onClick={() => signOut()}
                title="Sign out"
                className="p-1 opacity-70 hover:opacity-100 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Dev fast switcher */}
      {isMockAuth && (
        <div className="mt-2.5 pt-2 border-t border-current/20 flex items-center gap-1.5 overflow-x-auto text-[10px] font-mono">
          <span className="font-black uppercase tracking-wider shrink-0 opacity-80">
            TEST AS:
          </span>
          {allMockUsers.map(u => (
            <button
              key={u.id}
              onClick={() => switchMockUser(u.id)}
              className="px-2 py-0.5 rounded-none uppercase font-bold transition-all border border-current shrink-0"
              style={{
                backgroundColor: user?.id === u.id ? themeConfig.screenText : 'transparent',
                color: user?.id === u.id ? themeConfig.bg : themeConfig.screenText,
              }}
            >
              {u.display_name}
            </button>
          ))}
        </div>
      )}
    </header>
  );
};
