import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'black-yellow' | 'yellow-black' | 'white-black' | 'black-white';

export interface ThemeConfig {
  id: ThemeMode;
  name: string;
  shortName: string;
  bg: string;              // Canvas background
  boxBg: string;           // Ticket/Box background
  boxText: string;         // Text inside the box
  boxTextMuted: string;    // Muted text inside the box
  screenText: string;      // Header/screen text outside boxes
  screenTextMuted: string; // Header/screen text muted
  border: string;          // Sharp border
  buttonBg: string;        // Primary button
  buttonText: string;      // Primary button text
}

export const THEMES: Record<ThemeMode, ThemeConfig> = {
  // Option 1: Screenshot 1 & 3 — Yellow canvas with Square Black Boxes
  'black-yellow': {
    id: 'black-yellow',
    name: 'Yellow Canvas • Black Box',
    shortName: 'Yellow-Black',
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
  // Option 2: Screenshot 2 ("BOOKING PASS / NEW YORK CITY") — Black canvas with Yellow Ticket Box
  'yellow-black': {
    id: 'yellow-black',
    name: 'Black Canvas • Yellow Ticket',
    shortName: 'Black-Yellow',
    bg: '#000000',             // Deep pitch black canvas background
    boxBg: '#f8b72a',          // Bold yellow square flight boarding pass box
    boxText: '#000000',        // Deep black text inside yellow ticket
    boxTextMuted: '#523e07',
    screenText: '#ffffff',     // Stark white text on black canvas
    screenTextMuted: '#9ca3af',
    border: '#f8b72a',
    buttonBg: '#f8b72a',
    buttonText: '#000000',
  },
  // Option 3: Clean stark white box on black canvas
  'white-black': {
    id: 'white-black',
    name: 'Black Canvas • White Box',
    shortName: 'Black-White',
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
  // Option 4: White canvas with sharp black boxes
  'black-white': {
    id: 'black-white',
    name: 'White Canvas • Black Box',
    shortName: 'White-Black',
    bg: '#f4f4f5',             // Stark crisp white canvas background
    boxBg: '#000000',          // Pitch black square box
    boxText: '#ffffff',        // Stark white text inside box
    boxTextMuted: '#9ca3af',
    screenText: '#000000',     // Pitch black text on white
    screenTextMuted: '#52525b',
    border: '#000000',
    buttonBg: '#000000',
    buttonText: '#ffffff',
  },
};

interface ThemeContextType {
  theme: ThemeMode;
  themeConfig: ThemeConfig;
  setTheme: (theme: ThemeMode) => void;
  nextTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
const THEME_STORAGE_KEY = 'uno_league_theme_mode_v4';

const THEME_CYCLE: ThemeMode[] = ['black-yellow', 'yellow-black', 'white-black', 'black-white'];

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

  const nextTheme = () => {
    const currentIndex = THEME_CYCLE.indexOf(theme);
    const nextIndex = (currentIndex + 1) % THEME_CYCLE.length;
    setTheme(THEME_CYCLE[nextIndex]);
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
    <ThemeContext.Provider value={{ theme, themeConfig: THEMES[theme], setTheme, nextTheme }}>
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
