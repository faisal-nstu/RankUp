import React from 'react';
import { NavLink } from 'react-router-dom';
import { Trophy, PlusCircle, CheckSquare, History, Users } from 'lucide-react';
import { useGroup } from '../../context/GroupContext';
import { cn } from '../../lib/utils';

export const BottomNavigation: React.FC = () => {
  const { myPendingVoteCount, pendingSessionsCount } = useGroup();

  const navItems = [
    { to: '/', label: 'BOARD', icon: Trophy },
    { to: '/record', label: 'NEW', icon: PlusCircle },
    {
      to: '/approvals',
      label: 'VOTE',
      icon: CheckSquare,
      badge: myPendingVoteCount > 0 ? myPendingVoteCount : (pendingSessionsCount > 0 ? pendingSessionsCount : undefined),
    },
    { to: '/history', label: 'LOGS', icon: History },
    { to: '/members', label: 'PLAYERS', icon: Users },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-deep-black text-white border-t-4 border-deep-black shadow-brutal-lg max-w-xl mx-auto md:max-w-2xl px-2 py-2">
      <div className="flex items-center justify-around">
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center justify-center relative py-1 px-3 font-display font-black text-[10px] tracking-wider uppercase transition-all select-none',
                isActive
                  ? 'text-primary bg-white/10 shadow-sm border border-primary/40'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              )
            }
          >
            <div className="relative">
              <item.icon className="w-4 h-4 mb-0.5" />
              {item.badge !== undefined && (
                <span className="absolute -top-1.5 -right-3 text-[9px] font-mono font-black px-1.5 py-0.2 bg-primary text-deep-black border border-deep-black leading-none animate-pulse">
                  {item.badge}
                </span>
              )}
            </div>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
};
