import React from 'react';
import { NavLink } from 'react-router-dom';
import { Trophy, PlusCircle, CheckSquare, Users } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useTheme } from '../context/ThemeContext';

export const SimpleBottomNav: React.FC = () => {
  const { myPendingVoteCount, pendingSessionsCount } = useGroup();
  const { themeConfig } = useTheme();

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
      className="fixed bottom-0 left-0 right-0 border-t-2 z-50 flex items-center justify-around py-2.5 max-w-md mx-auto shadow-2xl transition-colors"
      style={{
        backgroundColor: themeConfig.boxBg,
        color: themeConfig.boxText,
        borderColor: themeConfig.border,
      }}
    >
      {navItems.map(item => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center relative py-1 px-3 text-[10px] font-black uppercase font-mono tracking-wider transition-all ${
              isActive ? 'scale-110 underline font-black' : 'opacity-60 hover:opacity-100'
            }`
          }
        >
          <div className="relative">
            <item.icon className="w-4 h-4 mb-0.5" />
            {item.badge !== undefined && (
              <span
                className="absolute -top-1.5 -right-3 text-[9px] font-black font-mono px-1 border leading-none"
                style={{
                  backgroundColor: themeConfig.buttonBg,
                  color: themeConfig.buttonText,
                  borderColor: themeConfig.border,
                }}
              >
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
