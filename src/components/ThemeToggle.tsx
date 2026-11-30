import React from 'react';
import { useTheme, THEMES, ThemeMode } from '../context/ThemeContext';

export const ThemeToggle: React.FC = () => {
  const { theme, setTheme, nextTheme, themeConfig } = useTheme();

  return (
    <div className="flex items-center gap-1">
      {/* Quick toggle pill buttons */}
      <div className="flex items-center border-2 border-current rounded-none p-0.5 text-[10px] font-mono font-black uppercase">
        {(Object.keys(THEMES) as ThemeMode[]).map(key => {
          const cfg = THEMES[key];
          const isSelected = theme === key;
          return (
            <button
              key={key}
              onClick={() => setTheme(key)}
              title={cfg.name}
              className={`px-1.5 py-0.5 uppercase transition-all ${
                isSelected
                  ? 'bg-current font-black shadow-sm'
                  : 'opacity-50 hover:opacity-100'
              }`}
            >
              <span
                style={{
                  color: isSelected ? cfg.bg : 'currentColor',
                }}
              >
                {cfg.shortName}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
