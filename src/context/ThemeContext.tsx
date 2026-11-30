import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeOption = 'violet' | 'green' | 'red' | 'yellow' | 'white';

export interface ThemeConfig {
  id: ThemeOption;
  name: string;
  badge: string;
  primary: string;
  primaryHover: string;
  primaryLight: string;
  accentText: string;
  glow: string;
}

export const THEMES: Record<ThemeOption, ThemeConfig> = {
  violet: {
    id: 'violet',
    name: 'Electric Violet',
    badge: 'bg-violet-500',
    primary: '#8b5cf6',
    primaryHover: '#7c3aed',
    primaryLight: '#a78bfa',
    accentText: 'text-violet-400',
    glow: 'rgba(139, 92, 246, 0.35)',
  },
  green: {
    id: 'green',
    name: 'Bold Emerald',
    badge: 'bg-emerald-500',
    primary: '#10b981',
    primaryHover: '#059669',
    primaryLight: '#34d399',
    accentText: 'text-emerald-400',
    glow: 'rgba(16, 185, 129, 0.35)',
  },
  red: {
    id: 'red',
    name: 'Vibrant Red',
    badge: 'bg-red-500',
    primary: '#ef4444',
    primaryHover: '#dc2626',
    primaryLight: '#f87171',
    accentText: 'text-red-400',
    glow: 'rgba(239, 68, 68, 0.35)',
  },
  yellow: {
    id: 'yellow',
    name: 'Cyber Yellow',
    badge: 'bg-amber-400',
    primary: '#f59e0b',
    primaryHover: '#d97706',
    primaryLight: '#fbbf24',
    accentText: 'text-amber-400',
    glow: 'rgba(245, 158, 11, 0.35)',
  },
  white: {
    id: 'white',
    name: 'Clean Monochrome',
    badge: 'bg-white',
    primary: '#ffffff',
    primaryHover: '#e2e8f0',
    primaryLight: '#f8fafc',
    accentText: 'text-white',
    glow: 'rgba(255, 255, 255, 0.25)',
  },
};

interface ThemeContextType {
  theme: ThemeOption;
  themeConfig: ThemeConfig;
  setTheme: (theme: ThemeOption) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
const THEME_STORAGE_KEY = 'uno_league_theme_v1';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeOption>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeOption;
    return (saved && THEMES[saved]) ? saved : 'yellow'; // default to bold energetic yellow or violet
  });

  const setTheme = (t: ThemeOption) => {
    setThemeState(t);
    localStorage.setItem(THEME_STORAGE_KEY, t);
    applyCssVariables(t);
  };

  const applyCssVariables = (t: ThemeOption) => {
    const config = THEMES[t];
    const root = document.documentElement;
    root.style.setProperty('--color-primary', config.primary);
    root.style.setProperty('--color-primary-hover', config.primaryHover);
    root.style.setProperty('--color-primary-light', config.primaryLight);
    root.style.setProperty('--theme-glow', config.glow);
    // Button text color for white / bright yellow vs darker accents
    root.style.setProperty(
      '--color-primary-foreground',
      t === 'white' || t === 'yellow' ? '#0d0f18' : '#ffffff'
    );
  };

  useEffect(() => {
    applyCssVariables(theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, themeConfig: THEMES[theme], setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
