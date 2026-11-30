import React from 'react';
import { NavLink } from 'react-router-dom';
import { Trophy, PlusCircle, CheckSquare, Users } from 'lucide-react';
import { useGroup } from '../context/GroupContext';

export const SimpleBottomNav: React.FC = () => {
  const { myPendingVoteCount, pendingSessionsCount } = useGroup();

  const navItems = [
    { to: '/', label: 'Rankings', icon: Trophy },
    { to: '/record', label: 'Log Wins', icon: PlusCircle },
    { 
      to: '/approvals', 
      label: 'Approvals', 
      icon: CheckSquare,
      badge: myPendingVoteCount > 0 ? myPendingVoteCount : (pendingSessionsCount > 0 ? pendingSessionsCount : undefined),
      badgeColor: myPendingVoteCount > 0 ? 'bg-amber-500' : 'bg-slate-700'
    },
    { to: '/members', label: 'Members', icon: Users },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-md border-t border-card-border px-4 py-2.5 z-50 flex items-center justify-around max-w-lg mx-auto md:max-w-2xl">
      {navItems.map(item => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center relative py-1 px-3 rounded-xl text-xs font-semibold transition-all ${
              isActive ? 'text-primary scale-105' : 'text-slate-400 hover:text-slate-200'
            }`
          }
        >
          <div className="relative">
            <item.icon className="w-5 h-5 mb-0.5" />
            {item.badge !== undefined && (
              <span className={`absolute -top-1.5 -right-2.5 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full ring-2 ring-card ${item.badgeColor}`}>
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
