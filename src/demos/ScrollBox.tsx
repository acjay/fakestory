/**
 * A box that scrolls its content, e.g. a wide number line on a phone, and
 * fades out whichever of its edges is cutting content off, to show there's
 * more to scroll to. An edge with nothing past it stays crisp, so a box with
 * nothing to scroll looks like any other.
 *
 * The fades are a mask on the box itself (see .scroll-fade in demo.css):
 * how far each edge fades is set as the box scrolls or changes size.
 */

import { useEffect, useRef, type ReactNode, type Ref } from 'react';

/** How far in from an edge the fade reaches, in pixels. */
export const FADE_SIZE = 28;

export function ScrollBox({
  className,
  children,
  ref,
}: {
  /** The box's own class, which makes it scroll, e.g. `overflow-x: auto`. */
  className: string;
  children: ReactNode;

  /** The box, for a demo that also scrolls or measures it itself. */
  ref?: Ref<HTMLDivElement>;
}) {
  const box = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const element = box.current;
    if (!element) {
      return;
    }

    // Fade each edge that has content past it.
    const update = () => {
      const { scrollLeft, scrollTop, scrollWidth, scrollHeight, clientWidth, clientHeight } = element;
      const fade = (isClipped: boolean) => `${isClipped ? FADE_SIZE : 0}px`;

      element.style.setProperty('--fade-left', fade(scrollLeft > 1));
      element.style.setProperty('--fade-right', fade(scrollLeft + clientWidth < scrollWidth - 1));
      element.style.setProperty('--fade-top', fade(scrollTop > 1));

      // A header that stays put as rows scroll under it (a sticky table head) isn't
      // cut off, so the top fade starts below it.
      const head = element.querySelector('thead');
      const isSticky = head !== null && getComputedStyle(head.querySelector('th') ?? head).position === 'sticky';
      element.style.setProperty('--fade-top-offset', `${isSticky ? head.offsetHeight : 0}px`);
      element.style.setProperty('--fade-bottom', fade(scrollTop + clientHeight < scrollHeight - 1));
    };
    update();

    // Again as it scrolls, and as it or its content changes size.
    element.addEventListener('scroll', update, { passive: true });
    const resizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    resizes?.observe(element);
    for (const child of element.children) {
      resizes?.observe(child);
    }

    return () => {
      element.removeEventListener('scroll', update);
      resizes?.disconnect();
    };
  }, []);

  // The box, to this component and to whoever else asked for it.
  const setBox = (element: HTMLDivElement | null) => {
    box.current = element;
    if (typeof ref === 'function') {
      ref(element);
    } else if (ref) {
      ref.current = element;
    }
  };

  return (
    <div className={`${className} scroll-fade`} ref={setBox}>
      {children}
    </div>
  );
}
