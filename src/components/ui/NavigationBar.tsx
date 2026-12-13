import React, { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { LogOut, Flame, ShieldAlert, Users, ChevronDown } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useGroup } from '../../context/GroupContext';
import { PlayerAvatar } from './PlayerAvatar';
import { CircleSwitcherSheet } from './CircleSwitcherSheet';

export const NavigationBar: React.FC = () => {
  const { user, signOut, isMockAuth, switchMockUser, allMockUsers } = useAuth();
  const { activeCircle, myPendingVoteCount, pendingSessionsCount } = useGroup();
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const desktopNav = [
    { to: '/', label: 'LEADERBOARD' },
    { to: '/record', label: 'NEW SESSION' },
    {
      to: '/approvals',
      label: 'APPROVALS',
      badge: myPendingVoteCount > 0 ? myPendingVoteCount : (pendingSessionsCount > 0 ? pendingSessionsCount : undefined),
    },
    { to: '/history', label: 'HISTORY' },
    { to: '/members', label: 'PLAYERS' },
  ];

  return (
    <header className="border-b-4 border-deep-black bg-primary text-deep-black sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        {/* Brand + Mobile-Friendly Circle Switcher */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Link to="/" className="flex items-center gap-2 group shrink-0">
            <div className="w-10 h-10 bg-deep-black text-primary flex items-center justify-center font-black text-xl border-2 border-deep-black shadow-brutal-sm group-hover:bg-neutral-900 transition">
              <Flame className="w-6 h-6 fill-primary" />
            </div>
            <div className="hidden xs:block sm:block">
              <h1 className="font-display font-black text-2xl tracking-tighter uppercase leading-none text-deep-black">
                RANKUP
              </h1>
              <p className="font-mono text-[10px] font-black uppercase tracking-widest text-deep-black/70">
                WIN TRACKER
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSwitcherOpen(true)}
            title="Switch or create Circle"
            className="flex items-center gap-1.5 px-2.5 py-1.5 border-2 border-deep-black bg-warm-cream text-deep-black hover:bg-deep-black hover:text-primary transition shadow-brutal-sm cursor-pointer max-w-[150px] sm:max-w-[180px]"
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span className="font-display font-black text-xs uppercase tracking-wider truncate">
              {activeCircle ? activeCircle.name : 'CIRCLES'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>

        {/* Desktop Nav Items */}
        <nav className="hidden md:flex items-center gap-1 font-display font-black text-xs tracking-wider uppercase">
          {desktopNav.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `px-3 py-2 border-2 border-transparent transition-all flex items-center gap-1.5 ${
                  isActive
                    ? 'border-deep-black bg-deep-black text-primary shadow-brutal-sm'
                    : 'text-deep-black hover:bg-black/10'
                }`
              }
            >
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="px-1.5 py-0.2 bg-deep-black text-primary font-mono text-[9px] font-black">
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User Identity & Logout */}
        <div className="flex items-center gap-3">
          {user && (
            <div className="flex items-center gap-2.5">
              <Link to={`/player/${user.id}`} className="flex items-center gap-2 group">
                <PlayerAvatar
                  displayName={user.display_name}
                  avatarUrl={user.avatar_url}
                  size="sm"
                />
                <span className="font-display font-black text-xs uppercase hidden sm:inline tracking-wider group-hover:underline">
                  {user.display_name}
                </span>
              </Link>
              <button
                onClick={() => signOut()}
                title="Sign Out"
                className="p-1.5 border-2 border-deep-black bg-warm-cream hover:bg-deep-black hover:text-white transition shadow-brutal-sm cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Dev Fast Switcher Bar */}
      {isMockAuth && (
        <div className="bg-deep-black text-white px-4 py-1.5 border-t border-deep-black flex items-center gap-2 overflow-x-auto text-[10px] font-mono">
          <span className="text-primary font-black uppercase tracking-wider shrink-0 flex items-center gap-1">
            <ShieldAlert className="w-3 h-3 text-primary" /> DEV ROLE:
          </span>
          {allMockUsers.map(u => (
            <button
              key={u.id}
              onClick={() => switchMockUser(u.id)}
              className={`px-2 py-0.5 uppercase font-bold tracking-wider transition-all border ${
                user?.id === u.id
                  ? 'bg-primary text-deep-black border-primary font-black'
                  : 'border-white/30 text-white/80 hover:border-white'
              }`}
            >
              {u.display_name}
            </button>
          ))}
        </div>
      )}

      <CircleSwitcherSheet
        open={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
      />
    </header>
  );
};
