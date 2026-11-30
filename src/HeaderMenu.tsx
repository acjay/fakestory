/**
 * A menu in the site header: an icon button that opens a panel below it,
 * e.g. the links. The panel closes on Escape, on a click or tap outside it,
 * or when a link in it is followed.
 *
 * It's a disclosure (a button and the panel it shows), not an ARIA menu, so
 * the panel can hold any content (links, settings, a table of contents)
 * and is navigated with Tab like the rest of the page.
 */

import type { ReactNode } from 'react';

import { usePopup } from './usePopup';

export function HeaderMenu({
  label,
  icon,
  wide = false,
  children,
}: {
  /** What the button opens, e.g. "Links", for its label and tooltip. */
  label: string;
  icon: ReactNode;

  /** A wider panel, e.g. for settings. */
  wide?: boolean;

  /** The panel's content, given a way to close it, e.g. after choosing an item. */
  children: (close: () => void) => ReactNode;
}) {
  const { open, setOpen, toggle, containerRef, popupId } = usePopup<HTMLDivElement>();

  return (
    <div className="header-menu" ref={containerRef}>
      <button
        type="button"
        className="header-menu-button"
        aria-label={label}
        title={label}
        aria-expanded={open}
        aria-controls={popupId}
        onClick={toggle}
      >
        {icon}
      </button>

      {open && (
        <div id={popupId} className={`header-menu-panel${wide ? ' is-wide' : ''}`} role="region" aria-label={label}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
