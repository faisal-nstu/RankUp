import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  Trophy, 
  PlusCircle, 
  CheckSquare, 
  History, 
  Users, 
  User, 
  LogOut,
  Flame,
  ShieldAlert
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGroup } from '../context/GroupContext';

export const Sidebar: React.FC = () => {
  const { user, signOut, isMockAuth, switchMockUser, allMockUsers } = useAuth();
  const { activeGroup, pendingSessionsCount, myPendingVoteCount } = useGroup();

  const navItems = [
    { to: '/', label: 'Dashboard', icon: Trophy },
    { to: '/record', label: 'Record Session', icon: PlusCircle },
    { 
      to: '/approvals', 
      label: 'Approval Center', 
      icon: CheckSquare, 
      badge: myPendingVoteCount > 0 ? myPendingVoteCount : (pendingSessionsCount > 0 ? pendingSessionsCount : undefined),
      badgeColor: myPendingVoteCount > 0 ? 'bg-amber-500' : 'bg-slate-700'
    },
    { to: '/history', label: 'Session History', icon: History },
    { to: `/player/${user?.id || ''}`, label: 'My Profile', icon: User },
    { to: '/group', label: 'Group Settings', icon: Users },
  ];

  return (
    <aside className="hidden md:flex flex-col w-64 bg-card border-r border-card-border h-screen sticky top-0 p-4">
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-2 py-4 mb-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-purple-400 flex items-center justify-center shadow-lg shadow-primary/20">
          <Flame className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-purple-100 to-purple-300 bg-clip-text text-transparent">
            UNO LEAGUE
          </h1>
          <p className="text-xs text-slate-400 truncate max-w-[140px]">
            {activeGroup?.name || 'No Group Selected'}
          </p>
        </div>
      </div>

      {/* Quick Mock User Switcher in dev/testing mode */}
      {isMockAuth && (
        <div className="mb-4 p-2.5 rounded-xl bg-surface-100/70 border border-card-border/60 text-xs">
          <div className="flex items-center gap-1.5 text-amber-400 font-semibold mb-1.5">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Dev Fast-Switch Role:</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {allMockUsers.map(u => (
              <button
                key={u.id}
                onClick={() => switchMockUser(u.id)}
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded text-left transition-all ${
                  user?.id === u.id
                    ? 'bg-primary text-white font-medium shadow-sm'
                    : 'bg-surface-200/50 text-slate-300 hover:bg-surface-200'
                }`}
              >
                <img src={u.avatar_url || ''} alt={u.display_name} className="w-4 h-4 rounded-full" />
                <span className="truncate">{u.display_name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Nav Links */}
      <nav className="flex-1 space-y-1">
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-sm transition-all ${
                isActive
                  ? 'bg-primary/20 text-purple-300 border border-primary/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-surface-100/50'
              }`
            }
          >
            <div className="flex items-center gap-3">
              <item.icon className="w-4 h-4" />
              <span>{item.label}</span>
            </div>
            {item.badge !== undefined && (
              <span className={`px-2 py-0.5 text-xs rounded-full font-bold text-white ${item.badgeColor}`}>
                {item.badge}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User Footer Profile */}
      <div className="mt-auto pt-4 border-t border-card-border">
        {user ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <img
                src={user.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.id}`}
                alt={user.display_name}
                className="w-8 h-8 rounded-full border border-card-border flex-shrink-0 bg-surface-200"
              />
              <div className="truncate">
                <p className="text-sm font-semibold text-slate-100 truncate">{user.display_name}</p>
                <p className="text-xs text-slate-500 truncate">{user.email || 'Group Member'}</p>
              </div>
            </div>
            <button
              onClick={() => signOut()}
              title="Sign Out"
              className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-surface-100 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <p className="text-xs text-slate-400">Not signed in</p>
        )}
      </div>
    </aside>
  );
};
