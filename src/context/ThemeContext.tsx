import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeId = 'yellow' | 'white' | 'red' | 'bluish-black';

export interface ThemeOption {
  id: ThemeId;
  name: string;
  swatch: string;
  swatchBorder: string;
  bg: string;
  ink: string;
  inkText: string;
  surface: string;
  muted: string;
  dotColor: string;
}

export const THEME_OPTIONS: Record<ThemeId, ThemeOption> = {
  yellow: {
    id: 'yellow',
    name: 'Golden Yellow',
    swatch: '#F7B52B',
    swatchBorder: '#080808',
    bg: '#F7B52B',
    ink: '#080808',
    inkText: '#FFFFFF',
    surface: '#F4E9D0',
    muted: '#D99B1D',
    dotColor: 'rgba(8, 8, 8, 0.08)',
  },
  white: {
    id: 'white',
    name: 'Pure White',
    swatch: '#FFFFFF',
    swatchBorder: '#080808',
    bg: '#FFFFFF',
    ink: '#080808',
    inkText: '#FFFFFF',
    surface: '#F3F4F6',
    muted: '#E5E7EB',
    dotColor: 'rgba(8, 8, 8, 0.07)',
  },
  red: {
    id: 'red',
    name: 'Crimson Red',
    swatch: '#d31d00',
    swatchBorder: '#080808',
    bg: '#d31d00',
    ink: '#080808',
    inkText: '#FFFFFF',
    surface: '#FFF1EE',
    muted: '#B01800',
    dotColor: 'rgba(8, 8, 8, 0.10)',
  },
  'bluish-black': {
    id: 'bluish-black',
    name: 'Bluish Black',
    swatch: '#1a1c26',
    swatchBorder: '#CBD5E1',
    bg: '#1a1c26',
    ink: '#E2E8F0',        // Lighter slate-white for buttons, borders, and primary accents
    inkText: '#1a1c26',    // Dark text inside light buttons
    surface: '#242838',    // Elevated bluish-slate card surface
    muted: '#93C5FD',      // Soft sky blue accent
    dotColor: 'rgba(226, 232, 240, 0.07)',
  },
};

interface ThemeContextType {
  theme: ThemeId;
  themeOption: ThemeOption;
  setTheme: (theme: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
const THEME_STORAGE_KEY = 'rankup_theme_v1';

const applyThemeToDom = (id: ThemeId) => {
  const cfg = THEME_OPTIONS[id];
  const root = document.documentElement;
  root.setAttribute('data-theme', id);
  root.style.setProperty('--theme-bg', cfg.bg);
  root.style.setProperty('--theme-ink', cfg.ink);
  root.style.setProperty('--theme-ink-text', cfg.inkText);
  root.style.setProperty('--theme-surface', cfg.surface);
  root.style.setProperty('--theme-muted', cfg.muted);
  root.style.setProperty('--theme-dot', cfg.dotColor);
  const patternFile = id === 'bluish-black' ? 'asfalt-light.png' : 'asfalt-dark.png';
  document.body.style.backgroundColor = cfg.bg;
  document.body.style.backgroundImage = `url("${import.meta.env.BASE_URL}${patternFile}")`;
  document.body.style.backgroundRepeat = 'repeat';
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeId>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeId;
    return saved && THEME_OPTIONS[saved] ? saved : 'yellow';
  });

  const setTheme = (id: ThemeId) => {
    setThemeState(id);
    localStorage.setItem(THEME_STORAGE_KEY, id);
    applyThemeToDom(id);
  };

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, themeOption: THEME_OPTIONS[theme], setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
};
