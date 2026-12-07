/**
 * Whether the opening page's splash (see Splash.tsx) stays on behind the
 * other pages, as the site's background, fixed in the window: the reader's
 * choice from the controls menu, on unless they turn it off, and remembered
 * in the browser.
 */

import { useSyncExternalStore } from 'react';

/** Where the choice is kept: "off", or nothing for on. public/preferences.js reads the same key. */
export const BACKGROUND_STORAGE_KEY = 'fakestory-background';

const listeners = new Set<() => void>();

function readBackground(): boolean {
  try {
    return localStorage.getItem(BACKGROUND_STORAGE_KEY) !== 'off';
  } catch {
    // Storage blocked: on, as by default.
    return true;
  }
}

/** The choice for this page, read once and kept up to date as it changes. */
let isOn: boolean | null = null;

function currentBackground(): boolean {
  isOn ??= readBackground();
  return isOn;
}

export function setBackground(on: boolean) {
  apply(on);

  try {
    if (on) {
      localStorage.removeItem(BACKGROUND_STORAGE_KEY);
    } else {
      localStorage.setItem(BACKGROUND_STORAGE_KEY, 'off');
    }
  } catch {
    // Storage blocked: the choice still applies to this page.
  }
}

function apply(on: boolean) {
  isOn = on;

  // Marked on <html> too, as public/preferences.js marks it before the page is drawn: the
  // built pages have the background in them, and the stylesheet hides it there if it's off.
  if (on) {
    delete document.documentElement.dataset.background;
  } else {
    document.documentElement.dataset.background = 'off';
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  // A choice made in another tab applies here too.
  const onStorage = (event: StorageEvent) => {
    if (event.key === BACKGROUND_STORAGE_KEY || event.key === null) {
      apply(event.newValue !== 'off');
    }
  };
  addEventListener('storage', onStorage);

  return () => {
    listeners.delete(listener);
    removeEventListener('storage', onStorage);
  };
}

/** Whether the background is on, kept up to date. On when drawn ahead of time, as by default. */
export function useBackground(): boolean {
  return useSyncExternalStore(subscribe, currentBackground, () => true);
}
