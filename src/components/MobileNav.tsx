import React from 'react';
import { NavLink } from 'react-router-dom';
import { Trophy, PlusCircle, CheckSquare, History, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGroup } from '../context/GroupContext';

export const MobileNav: React.FC = () => {
  const { user } = useAuth();
  const { myPendingVoteCount, pendingSessionsCount } = useGroup();

  const navItems = [
    { to: '/', label: 'Board', icon: Trophy },
    { to: '/record', label: 'Record', icon: PlusCircle },
    { 
      to: '/approvals', 
      label: 'Approvals', 
      icon: CheckSquare,
      badge: myPendingVoteCount > 0 ? myPendingVoteCount : (pendingSessionsCount > 0 ? pendingSessionsCount : undefined)
    },
    { to: '/history', label: 'History', icon: History },
    { to: `/player/${user?.id || ''}`, label: 'Profile', icon: User },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-md border-t border-card-border px-3 py-2 z-50 flex items-center justify-around">
      {navItems.map(item => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center relative py-1 px-2.5 rounded-lg text-xs font-medium transition-colors ${
              isActive ? 'text-primary' : 'text-slate-400 hover:text-slate-200'
            }`
          }
        >
          <div className="relative">
            <item.icon className="w-5 h-5 mb-0.5" />
            {item.badge !== undefined && (
              <span className="absolute -top-1 -right-2 bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full ring-2 ring-card">
                {item.badge}
              </span>
            )}
          </div>
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
};
