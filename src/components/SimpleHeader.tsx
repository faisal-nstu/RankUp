import React from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGroup } from '../context/GroupContext';
import { ThemeToggle } from './ThemeToggle';
import { useTheme } from '../context/ThemeContext';

export const SimpleHeader: React.FC = () => {
  const { user, isMockAuth, switchMockUser, allMockUsers, signOut } = useAuth();
  const { activeGroup } = useGroup();
  const { theme } = useTheme();

  const textColor = theme === 'black-yellow' ? 'text-black' : 'text-white';
  const subtextColor = theme === 'black-yellow' ? 'text-black/70' : 'text-white/70';
  const borderColor = theme === 'black-yellow' ? 'border-black' : 'border-white';

  return (
    <header className="px-4 pt-4 pb-2 max-w-md mx-auto w-full">
      <div className="flex items-center justify-between gap-2">
        {/* Brand: Flight App style clean bold typography */}
        <div>
          <h1 className={`font-black text-xl tracking-tighter uppercase leading-none ${textColor}`}>
            UNO LEAGUE
          </h1>
          <p className={`text-[11px] font-extrabold uppercase tracking-widest mt-0.5 ${subtextColor}`}>
            {activeGroup?.name || 'Uno League'}
          </p>
        </div>

        {/* Right side: Theme toggle (Black-Yellow / White-Black) + User info */}
        <div className="flex items-center gap-2">
          <ThemeToggle />

          {user && (
            <div className="flex items-center gap-1.5 pl-1">
              <img
                src={user.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.id}`}
                alt={user.display_name}
                className={`w-7 h-7 rounded-none border-2 ${borderColor} object-cover bg-white`}
              />
              <button
                onClick={() => signOut()}
                title="Sign out"
                className={`p-1 ${subtextColor} hover:${textColor} transition`}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Dev fast switcher */}
      {isMockAuth && (
        <div className={`mt-3 pt-2 border-t border-current/20 flex items-center gap-1.5 overflow-x-auto text-[10px] font-mono`}>
          <span className={`font-black uppercase tracking-wider ${textColor}`}>
            TEST ROLE:
          </span>
          {allMockUsers.map(u => (
            <button
              key={u.id}
              onClick={() => switchMockUser(u.id)}
              className={`px-2 py-0.5 rounded-none uppercase font-bold transition-all border ${borderColor} ${
                user?.id === u.id
                  ? theme === 'black-yellow' ? 'bg-black text-white' : 'bg-white text-black'
                  : 'bg-transparent text-current opacity-70 hover:opacity-100'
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
