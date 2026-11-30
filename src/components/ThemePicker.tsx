import React from 'react';
import { useTheme, THEMES, ThemeOption } from '../context/ThemeContext';

export const ThemePicker: React.FC = () => {
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex items-center gap-1.5 p-1 bg-black/10 backdrop-blur-md rounded-full border border-black/20">
      {(Object.keys(THEMES) as ThemeOption[]).map(key => {
        const cfg = THEMES[key];
        const isSelected = theme === key;
        return (
          <button
            key={key}
            onClick={() => setTheme(key)}
            title={cfg.name}
            className={`w-5 h-5 rounded-full transition-all flex items-center justify-center border border-black/40 ${cfg.badge} ${
              isSelected ? 'scale-125 ring-2 ring-black shadow-md' : 'opacity-70 hover:opacity-100 hover:scale-110'
            }`}
          >
            {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-black" />}
          </button>
        );
      })}
    </div>
  );
};
