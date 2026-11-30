import React from 'react';
import { useTheme } from '../context/ThemeContext';

export const ThemeToggle: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className={`px-3 py-1.5 rounded-none border-2 font-mono text-[11px] font-black uppercase tracking-wider transition-all active:scale-95 flex items-center gap-1.5 ${
        theme === 'black-yellow'
          ? 'bg-black text-white border-black hover:bg-black/90'
          : 'bg-white text-black border-white hover:bg-white/90'
      }`}
    >
      <div
        className={`w-2.5 h-2.5 rounded-none border ${
          theme === 'black-yellow' ? 'bg-[#f8b72a] border-white' : 'bg-black border-black'
        }`}
      />
      <span>{theme === 'black-yellow' ? 'Black-Yellow' : 'White-Black'}</span>
    </button>
  );
};
