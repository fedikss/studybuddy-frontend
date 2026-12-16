import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const KEY = 'studybuddy_theme';
const ThemeContext = createContext({ theme: 'light', toggle: () => {} });
export const useTheme = () => useContext(ThemeContext);

const initial = () => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    /* localStorage недоступен */
  }
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

/** Светлая/тёмная тема: выбор пользователя сохраняется, по умолчанию — как в системе. */
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const t = initial();
    document.documentElement.setAttribute('data-theme', t); // сразу, до первой отрисовки — без мигания
    return t;
  });
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      /* игнорируем */
    }
  }, [theme]);
  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  const value = useMemo(() => ({ theme, toggle }), [theme, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
