import React from 'react';
import { Flame, LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGroup } from '../context/GroupContext';
import { ThemePicker } from './ThemePicker';

export const SimpleHeader: React.FC = () => {
  const { user, isMockAuth, switchMockUser, allMockUsers, signOut } = useAuth();
  const { activeGroup } = useGroup();

  return (
    <header className="px-4 pt-4 pb-2 max-w-md mx-auto w-full">
      <div className="flex items-center justify-between gap-2">
        {/* Left: App Logo Icon & Title */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-black flex items-center justify-center shadow-md">
            <Flame className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-black text-base tracking-tighter text-black uppercase leading-tight">
              UNO LEAGUE
            </h1>
            <p className="text-[11px] font-bold text-black/60 truncate max-w-[130px]">
              {activeGroup?.name || 'Uno League'}
            </p>
          </div>
        </div>

        {/* Right: Theme picker & User */}
        <div className="flex items-center gap-2">
          <ThemePicker />

          {user && (
            <div className="flex items-center gap-1.5 pl-1">
              <img
                src={user.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.id}`}
                alt={user.display_name}
                className="w-8 h-8 rounded-full border-2 border-black object-cover bg-white"
              />
              <button
                onClick={() => signOut()}
                title="Sign out"
                className="p-1 text-black/60 hover:text-black transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Dev role switcher */}
      {isMockAuth && (
        <div className="mt-3 pt-2 border-t border-black/15 flex items-center gap-1.5 overflow-x-auto text-[11px]">
          <span className="text-black font-extrabold whitespace-nowrap flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5" /> As:
          </span>
          {allMockUsers.map(u => (
            <button
              key={u.id}
              onClick={() => switchMockUser(u.id)}
              className={`px-2.5 py-0.5 rounded-full whitespace-nowrap transition-all font-bold ${
                user?.id === u.id
                  ? 'bg-black text-white shadow-sm'
                  : 'bg-black/10 text-black hover:bg-black/20'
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
