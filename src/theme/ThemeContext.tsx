import React, { createContext, useContext, useMemo } from 'react';
import { darkTheme, lightTheme, ThemeTokens } from './tokens';

interface ThemeContextValue {
  theme: ThemeTokens;
  toggleDarkMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: darkTheme,
  toggleDarkMode: () => {},
});

export const ThemeProvider: React.FC<{
  darkMode: boolean;
  onToggleDarkMode: () => void;
  children: React.ReactNode;
}> = ({ darkMode, onToggleDarkMode, children }) => {
  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: darkMode ? darkTheme : lightTheme,
      toggleDarkMode: onToggleDarkMode,
    }),
    [darkMode, onToggleDarkMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
