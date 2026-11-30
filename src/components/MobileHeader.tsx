import React from 'react';
import { Flame, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGroup } from '../context/GroupContext';
import { Link } from 'react-router-dom';

export const MobileHeader: React.FC = () => {
  const { user, isMockAuth, switchMockUser, allMockUsers } = useAuth();
  const { activeGroup } = useGroup();

  return (
    <header className="md:hidden flex flex-col bg-card border-b border-card-border px-4 py-3 sticky top-0 z-40">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Flame className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-tight text-white leading-tight">
              UNO LEAGUE
            </h1>
            <p className="text-[11px] text-slate-400 truncate max-w-[150px]">
              {activeGroup?.name || 'Uno Group'}
            </p>
          </div>
        </div>

        <Link to={`/player/${user?.id || ''}`} className="flex items-center gap-2">
          {user && (
            <img
              src={user.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.id}`}
              alt={user.display_name}
              className="w-7 h-7 rounded-full border border-card-border"
            />
          )}
        </Link>
      </div>

      {isMockAuth && (
        <div className="mt-2 pt-2 border-t border-card-border/50 flex items-center gap-1.5 overflow-x-auto text-[11px]">
          <span className="text-amber-400 font-semibold whitespace-nowrap flex items-center gap-1">
            <ShieldAlert className="w-3 h-3" /> As:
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
