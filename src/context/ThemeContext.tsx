
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  lightTheme,
  darkTheme,
  type AppTheme,
} from '../constants/theme';

type ThemeContextType = {
  isDarkMode: boolean;
  theme: AppTheme;
  loading: boolean;
  error: string | null;
  toggleTheme: () => void;
};

const THEME_STORAGE_KEY = '@notely/dark-mode';

const ThemeContext = createContext<ThemeContextType | undefined>(
  undefined,
);

type ThemeProviderProps = {
  children: ReactNode;
};

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadTheme = async () => {
      try {
        const storedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (active && storedTheme !== null) {
          setIsDarkMode(storedTheme === 'true');
        }
      } catch {
        if (active) {
          setError('Could not load your saved appearance setting.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadTheme();

    return () => {
      active = false;
    };
  }, []);

  const toggleTheme = () => {
    const nextMode = !isDarkMode;
    setIsDarkMode(nextMode);
    void AsyncStorage.setItem(THEME_STORAGE_KEY, String(nextMode))
      .then(() => setError(null))
      .catch(() => setError('Could not save your appearance setting.'));
  };

  const theme = isDarkMode ? darkTheme : lightTheme;

  return (
    <ThemeContext.Provider
      value={{ isDarkMode, theme, loading, error, toggleTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }

  return context;
}
