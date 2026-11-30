import React from 'react';
import { useTheme, THEMES, ThemeOption } from '../context/ThemeContext';
import { Palette } from 'lucide-react';

export const ThemePicker: React.FC = () => {
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex items-center gap-1.5 p-1 bg-surface-100/80 border border-card-border/80 rounded-full">
      <Palette className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-0.5 shrink-0" />
      <div className="flex items-center gap-1">
        {(Object.keys(THEMES) as ThemeOption[]).map(key => {
          const cfg = THEMES[key];
          const isSelected = theme === key;
          return (
            <button
              key={key}
              onClick={() => setTheme(key)}
              title={cfg.name}
              className={`w-5 h-5 rounded-full transition-all flex items-center justify-center ${cfg.badge} ${
                isSelected
                  ? 'ring-2 ring-white ring-offset-2 ring-offset-card scale-110 shadow-md'
                  : 'opacity-70 hover:opacity-100 hover:scale-105'
              }`}
            >
              {isSelected && (
                <div
                  className={`w-1.5 h-1.5 rounded-full ${
                    key === 'white' || key === 'yellow' ? 'bg-slate-900' : 'bg-white'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
