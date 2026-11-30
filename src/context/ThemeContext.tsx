import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeOption = 'yellow' | 'green' | 'red' | 'white';

export interface ThemeConfig {
  id: ThemeOption;
  name: string;
  badge: string;
  bg: string;              // Main app canvas background (bold color or white)
  surface: string;         // Slightly adjusted tint for input areas/cards
  text: string;            // Primary typography (pitch black or very dark)
  textMuted: string;       // Secondary typography
  border: string;          // Thin high-contrast black border
  blackCardBg: string;     // Pitch black card/ticket (#000000 or #0a0a0a)
  blackCardText: string;   // White text inside pitch black cards
}

export const THEMES: Record<ThemeOption, ThemeConfig> = {
  yellow: {
    id: 'yellow',
    name: 'Bold Taxi Yellow',
    badge: 'bg-[#fab826]',
    bg: '#fab826',             // Warm bold vibrant yellow from the screenshot
    surface: '#eeb020',
    text: '#000000',
    textMuted: '#3d2e05',
    border: '#000000',
    blackCardBg: '#050505',
    blackCardText: '#ffffff',
  },
  green: {
    id: 'green',
    name: 'Bold Acid Green',
    badge: 'bg-[#22c55e]',
    bg: '#22c55e',             // High-voltage bold emerald/acid green
    surface: '#1ca850',
    text: '#000000',
    textMuted: '#063816',
    border: '#000000',
    blackCardBg: '#050505',
    blackCardText: '#ffffff',
  },
  red: {
    id: 'red',
    name: 'Bold Crimson Red',
    badge: 'bg-[#ff3b30]',
    bg: '#ff3b30',             // High-energy bold red
    surface: '#e03228',
    text: '#000000',
    textMuted: '#420b08',
    border: '#000000',
    blackCardBg: '#050505',
    blackCardText: '#ffffff',
  },
  white: {
    id: 'white',
    name: 'Stark High-Contrast White',
    badge: 'bg-[#f4f4f5]',
    bg: '#f4f4f6',             // Clean stark minimal white/light grey canvas
    surface: '#e4e4e7',
    text: '#000000',
    textMuted: '#52525b',
    border: '#000000',
    blackCardBg: '#000000',
    blackCardText: '#ffffff',
  },
};

interface ThemeContextType {
  theme: ThemeOption;
  themeConfig: ThemeConfig;
  setTheme: (theme: ThemeOption) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
const THEME_STORAGE_KEY = 'uno_league_theme_bold_v2';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeOption>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeOption;
    return (saved && THEMES[saved]) ? saved : 'yellow';
  });

  const setTheme = (t: ThemeOption) => {
    setThemeState(t);
    localStorage.setItem(THEME_STORAGE_KEY, t);
    applyCssVariables(t);
  };

  const applyCssVariables = (t: ThemeOption) => {
    const config = THEMES[t];
    const root = document.documentElement;
    root.style.setProperty('--app-bg', config.bg);
    root.style.setProperty('--app-surface', config.surface);
    root.style.setProperty('--app-text', config.text);
    root.style.setProperty('--app-text-muted', config.textMuted);
    root.style.setProperty('--app-border', config.border);
    root.style.setProperty('--card-black', config.blackCardBg);
    root.style.setProperty('--card-black-text', config.blackCardText);
    document.body.style.backgroundColor = config.bg;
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
