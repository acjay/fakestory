/**
 * Light or dark: the system's, or the reader's choice from the controls
 * menu, remembered in the browser. A choice is set as `data-theme` on <html>,
 * which the stylesheets follow (see scripts/postcss-theme-choice.ts);
 * public/preferences.js applies a remembered one before the page is drawn.
 */

import { useSyncExternalStore } from 'react';

export type Theme = 'system' | 'light' | 'dark';

export const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: 'Auto' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

/** Where the choice is kept; public/preferences.js reads the same key. */
export const THEME_STORAGE_KEY = 'fakestory-theme';

const listeners = new Set<() => void>();

export function currentTheme(): Theme {
  const theme = globalThis.document?.documentElement.dataset.theme;
  return theme === 'light' || theme === 'dark' ? theme : 'system';
}

export function setTheme(theme: Theme) {
  apply(theme);

  try {
    if (theme === 'system') {
      localStorage.removeItem(THEME_STORAGE_KEY);
    } else {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    }
  } catch {
    // Storage blocked: the choice still applies to this page.
  }
}

function apply(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'system') {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = theme;
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  // A choice made in another tab applies here too.
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) {
      const theme = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : 'system';
      apply(theme);
    }
  };
  addEventListener('storage', onStorage);

  return () => {
    listeners.delete(listener);
    removeEventListener('storage', onStorage);
  };
}

/** The current choice, kept up to date. "system" when drawn ahead of time. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, currentTheme, () => 'system');
}
