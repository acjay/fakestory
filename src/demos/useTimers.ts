/**
 * Things to do after a while, e.g. the notes of a scale or a tune, one after
 * another: each `at` a time from now, all of them called off by `clear`, or
 * when the demo goes away. Something due at 0 happens at once, so a sound
 * plays from the click that started it, as browsers require.
 */

import { useEffect, useRef } from 'react';

export function useTimers() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clear = () => timers.current.splice(0).forEach(clearTimeout);
  useEffect(() => clear, []);

  const at = (ms: number, action: () => void) => {
    if (ms === 0) {
      action();
    } else {
      timers.current.push(setTimeout(action, ms));
    }
  };

  return { at, clear };
}
