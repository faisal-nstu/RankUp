import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'black-yellow' | 'white-black';

export interface ThemeConfig {
  id: ThemeMode;
  name: string;
  bg: string;              // Canvas background
  boxBg: string;           // Square box background
  boxText: string;         // Text inside the box
  boxTextMuted: string;    // Muted text inside the box
  screenText: string;      // Header/screen text outside boxes
  screenTextMuted: string; // Header/screen text muted
  border: string;          // Sharp border
  buttonBg: string;        // Primary button
  buttonText: string;      // Primary button text
}

export const THEMES: Record<ThemeMode, ThemeConfig> = {
  'black-yellow': {
    id: 'black-yellow',
    name: 'Black on Yellow (Default)',
    bg: '#f8b72a',             // Bold warm golden yellow background
    boxBg: '#000000',          // Pure square black box
    boxText: '#ffffff',        // Stark white text inside box
    boxTextMuted: '#9ca3af',
    screenText: '#000000',     // Pitch black labels on yellow
    screenTextMuted: '#453303',
    border: '#000000',
    buttonBg: '#000000',
    buttonText: '#ffffff',
  },
  'white-black': {
    id: 'white-black',
    name: 'White on Black (Monochrome)',
    bg: '#0a0a0a',             // Deep black canvas background
    boxBg: '#ffffff',          // Pure stark white square box
    boxText: '#000000',        // Pitch black text inside box
    boxTextMuted: '#4b5563',
    screenText: '#ffffff',     // White labels on black
    screenTextMuted: '#9ca3af',
    border: '#ffffff',
    buttonBg: '#ffffff',
    buttonText: '#000000',
  },
};

interface ThemeContextType {
  theme: ThemeMode;
  themeConfig: ThemeConfig;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
const THEME_STORAGE_KEY = 'uno_league_theme_mode_v3';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode;
    return (saved && THEMES[saved]) ? saved : 'black-yellow';
  });

  const setTheme = (t: ThemeMode) => {
    setThemeState(t);
    localStorage.setItem(THEME_STORAGE_KEY, t);
    applyTheme(t);
  };

  const toggleTheme = () => {
    setTheme(theme === 'black-yellow' ? 'white-black' : 'black-yellow');
  };

  const applyTheme = (t: ThemeMode) => {
    const config = THEMES[t];
    const root = document.documentElement;
    root.style.setProperty('--app-bg', config.bg);
    root.style.setProperty('--box-bg', config.boxBg);
    root.style.setProperty('--box-text', config.boxText);
    root.style.setProperty('--box-text-muted', config.boxTextMuted);
    root.style.setProperty('--screen-text', config.screenText);
    root.style.setProperty('--screen-text-muted', config.screenTextMuted);
    root.style.setProperty('--border-color', config.border);
    root.style.setProperty('--button-bg', config.buttonBg);
    root.style.setProperty('--button-text', config.buttonText);
    document.body.style.backgroundColor = config.bg;
  };

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, themeConfig: THEMES[theme], setTheme, toggleTheme }}>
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
