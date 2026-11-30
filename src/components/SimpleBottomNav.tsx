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
    },
    { to: '/members', label: 'Members', icon: Users },
  ];

  return (
    <nav className="fixed bottom-3 left-4 right-4 bg-black text-white px-4 py-2.5 z-50 flex items-center justify-around max-w-sm mx-auto rounded-full shadow-2xl border-2 border-black">
      {navItems.map(item => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center relative py-1 px-3 rounded-full text-xs font-black transition-all ${
              isActive ? 'text-yellow-400 scale-110' : 'text-white/60 hover:text-white'
            }`
          }
        >
          <div className="relative">
            <item.icon className="w-5 h-5 mb-0.5" />
            {item.badge !== undefined && (
              <span className="absolute -top-1.5 -right-2.5 text-black bg-yellow-400 text-[10px] font-black px-1.5 py-0.2 rounded-full ring-2 ring-black">
                {item.badge}
              </span>
            )}
          </div>
          <span className="tracking-tight text-[10px] uppercase font-bold">{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
};
