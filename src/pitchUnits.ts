/**
 * How the site measures pitch distances: in octaves by default, or in cents
 * for readers who already know them. The reader's choice from the controls
 * menu, remembered in the browser.
 *
 * The story's text has both in it (see PitchDistance.tsx), and the
 * stylesheet shows the chosen one, marked on <html> before the page is
 * drawn (public/preferences.js), so it never flashes the other way. Demos
 * follow it with usePitchUnits.
 */

import { useSyncExternalStore } from 'react';

import type { PitchUnits } from './music/pitchDistances';

/** Where the choice is kept: "cents", or nothing for octaves. public/preferences.js reads the same key. */
export const PITCH_UNITS_STORAGE_KEY = 'fakestory-pitch-units';

const listeners = new Set<() => void>();

function readPitchUnits(): PitchUnits {
  try {
    return localStorage.getItem(PITCH_UNITS_STORAGE_KEY) === 'cents' ? 'cents' : 'octaves';
  } catch {
    // Storage blocked: octaves, as by default.
    return 'octaves';
  }
}

/** The choice for this page, read once and kept up to date as it changes. */
let current: PitchUnits | null = null;

function currentPitchUnits(): PitchUnits {
  current ??= readPitchUnits();
  return current;
}

export function setPitchUnits(units: PitchUnits) {
  apply(units);

  try {
    if (units === 'cents') {
      localStorage.setItem(PITCH_UNITS_STORAGE_KEY, 'cents');
    } else {
      localStorage.removeItem(PITCH_UNITS_STORAGE_KEY);
    }
  } catch {
    // Storage blocked: the choice still applies to this page.
  }
}

function apply(units: PitchUnits) {
  current = units;

  // Marked on <html> too, as public/preferences.js marks it, for the stylesheet.
  if (units === 'cents') {
    document.documentElement.dataset.pitchUnits = 'cents';
  } else {
    delete document.documentElement.dataset.pitchUnits;
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  // A choice made in another tab applies here too.
  const onStorage = (event: StorageEvent) => {
    if (event.key === PITCH_UNITS_STORAGE_KEY || event.key === null) {
      apply(event.newValue === 'cents' ? 'cents' : 'octaves');
    }
  };
  addEventListener('storage', onStorage);

  return () => {
    listeners.delete(listener);
    removeEventListener('storage', onStorage);
  };
}

/** The units pitch distances are shown in, kept up to date. Octaves when drawn ahead of time, as by default. */
export function usePitchUnits(): PitchUnits {
  return useSyncExternalStore(subscribe, currentPitchUnits, () => 'octaves');
}
