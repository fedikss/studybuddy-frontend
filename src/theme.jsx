import { flushSync } from 'react-dom';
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
  /** Смена темы «расходящимся кругом» от точки клика (View Transitions API), иначе — мгновенно. */
  const toggle = useCallback((e) => {
    const flip = () => setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      return next;
    });
    const root = document.documentElement;
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return flip();
    const x = e?.clientX ?? innerWidth / 2;
    const y = e?.clientY ?? 0;
    root.style.setProperty('--vx', `${x}px`);
    root.style.setProperty('--vy', `${y}px`);
    root.style.setProperty('--vr', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    root.dataset.vt = 'theme';
    const vt = document.startViewTransition(() => flushSync(flip));
    vt.finished.finally(() => delete root.dataset.vt);
  }, []);
  const value = useMemo(() => ({ theme, toggle }), [theme, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
