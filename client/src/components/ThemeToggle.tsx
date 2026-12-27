import { useReducedMotion } from 'framer-motion';
import { flushSync } from 'react-dom';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

// Desktop and mobile can both mount a toggle. Only one snapshot transition
// may run at once, even if navigation remounts a button during the reveal.
let themeTransitionActive = false;

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const reduceMotion = useReducedMotion();
  const isDark = theme === 'dark';

  function switchTheme() {
    if (themeTransitionActive) return;
    if (reduceMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !document.startViewTransition) {
      toggleTheme();
      return;
    }
    const root = document.documentElement;
    themeTransitionActive = true;
    root.classList.add('theme-switching');
    const finish = () => {
      themeTransitionActive = false;
      root.classList.remove('theme-switching');
    };
    try {
      // Capture complete old and new themes. CSS handles the compositor
      // crossfade so no asynchronous WAAPI clip-path can flash a frame.
      const transition = document.startViewTransition(() => flushSync(toggleTheme));
      void transition.ready.catch(() => {});
      void transition.finished.then(finish, finish);
    } catch {
      finish();
      toggleTheme();
    }
  }

  return (
    <button
      type="button"
      onClick={switchTheme}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      className="theme-toggle relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-ink cursor-pointer"
    >
      <span aria-hidden="true" className="theme-toggle-icon" data-active={!isDark}><Sun size={17} strokeWidth={1.8} /></span>
      <span aria-hidden="true" className="theme-toggle-icon" data-active={isDark}><Moon size={17} strokeWidth={1.8} /></span>
    </button>
  );
}
