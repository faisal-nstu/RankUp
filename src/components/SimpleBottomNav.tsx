import React from 'react';
import { NavLink } from 'react-router-dom';
import { Trophy, PlusCircle, CheckSquare, Users } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useTheme } from '../context/ThemeContext';

export const SimpleBottomNav: React.FC = () => {
  const { myPendingVoteCount, pendingSessionsCount } = useGroup();
  const { theme } = useTheme();

  const isYellow = theme === 'black-yellow';

  const navItems = [
    { to: '/', label: 'Rankings', icon: Trophy },
    { to: '/record', label: 'Log', icon: PlusCircle },
    { 
      to: '/approvals', 
      label: 'Approvals', 
      icon: CheckSquare,
      badge: myPendingVoteCount > 0 ? myPendingVoteCount : (pendingSessionsCount > 0 ? pendingSessionsCount : undefined),
    },
    { to: '/members', label: 'Members', icon: Users },
  ];

  return (
    <nav
      className={`fixed bottom-0 left-0 right-0 border-t-2 z-50 flex items-center justify-around py-2.5 max-w-md mx-auto transition-colors ${
        isYellow
          ? 'bg-black text-white border-black'
          : 'bg-white text-black border-white'
      }`}
    >
      {navItems.map(item => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center relative py-1 px-3 text-[11px] font-black uppercase font-mono tracking-wider transition-all ${
              isActive
                ? (isYellow ? 'text-[#f8b72a] font-black' : 'text-black underline font-black')
                : (isYellow ? 'text-white/60 hover:text-white' : 'text-black/60 hover:text-black')
            }`
          }
        >
          <div className="relative">
            <item.icon className="w-4 h-4 mb-0.5" />
            {item.badge !== undefined && (
              <span className={`absolute -top-1.5 -right-3 text-[9px] font-black font-mono px-1 border leading-none ${
                isYellow
                  ? 'bg-[#f8b72a] text-black border-black'
                  : 'bg-black text-white border-white'
              }`}>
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
