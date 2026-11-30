import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';

/**
 * Open/closed state for an inline popup (glossary terms, footnotes).
 *
 * While open, it closes on a click or tap anywhere outside `containerRef`,
 * or on Escape.
 */
export function usePopup<T extends HTMLElement>() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<T>(null);
  const popupId = useId();

  useEffect(() => {
    if (!open) {
      return;
    }

    const closeIfOutside = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', closeIfOutside);
    document.addEventListener('keydown', closeOnEscape);

    return () => {
      document.removeEventListener('pointerdown', closeIfOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  return { open, setOpen, toggle: () => setOpen((wasOpen) => !wasOpen), containerRef, popupId };
}

/** Space kept between a popup and the edge of the window. */
const EDGE_MARGIN = 12;

/**
 * Keeps an open popup within the window: one that would run off the right
 * edge (e.g. for words near the end of a line) moves left. Popups pinned to
 * the bottom of a phone's screen are left as they are.
 */
export function useKeepInWindow(popupRef: RefObject<HTMLElement | null>, open: boolean) {
  // Layout effects aren't run on the server, and React warns about them there.
  const useBrowserLayoutEffect = typeof window === 'undefined' ? () => {} : useLayoutEffect;

  useBrowserLayoutEffect(() => {
    const popup = popupRef.current;
    if (!open || !popup || getComputedStyle(popup).position === 'fixed') {
      return;
    }

    popup.style.removeProperty('left');
    const box = popup.getBoundingClientRect();
    const overflow = box.right - (document.documentElement.clientWidth - EDGE_MARGIN);
    if (overflow > 0) {
      const shift = Math.min(overflow, box.left - EDGE_MARGIN);
      popup.style.left = `${-Math.max(0, shift)}px`;
    }
  });
}
