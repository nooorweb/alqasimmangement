import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { activeAcademy } from '../config/academy';

const ThemeContext = createContext(null);

export const useTheme = () => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }

  return context;
};

export const ThemeProvider = ({ children }) => {
  const preferredMode = activeAcademy.themeMode === 'dark' ? 'dark' : 'light';
  const [mode, setMode] = useState(() => localStorage.getItem('themeMode') || preferredMode);

  useEffect(() => {
    const root = document.documentElement;
    const isDark = mode === 'dark';

    root.classList.toggle('dark', isDark);
    root.style.setProperty('--academy-theme-color', activeAcademy.themeColor || '#6d28d9');
    document.title = `${activeAcademy.portalTitle} | ${activeAcademy.shortName}`;
    localStorage.setItem('themeMode', mode);
  }, [mode]);

  const value = useMemo(
    () => ({
      mode,
      isDark: mode === 'dark',
      academy: activeAcademy,
      toggleMode: () => setMode((currentMode) => (currentMode === 'dark' ? 'light' : 'dark')),
      setMode,
    }),
    [mode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
