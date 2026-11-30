import { useRef, type MouseEvent, type ReactNode } from 'react';

import { DetailTrail, GlossaryLinks } from './glossary';
import { useKeepInWindow, usePopup } from './usePopup';

type Props = {
  /** The anchored text, rendered as normal prose. */
  children: ReactNode;

  /** The footnote's content, shown in the popup. */
  note: ReactNode;

  /** What the ♪ button is called for screen readers. Default "Footnote". */
  label?: string;

  /**
   * Whether to show the ♪ (default true). Without it, the anchored text itself
   * is the button, with the same hover highlight and popup, and `label` is
   * added to its name for screen readers, e.g. "400Hz (about this number)".
   */
  marker?: boolean;

  /** Glossary terms in the anchored text: the note links to their entries. */
  terms?: string[];
};

/**
 * Anchored text followed by a small ♪ marker, behaving as one unit: clicking
 * anywhere on the text or the marker toggles the note, and hovering either
 * highlights both (see `.footnote` in style.css).
 *
 * The ♪ is the real button, so keyboard and screen-reader users get a single
 * focusable control. Clicking the text is a convenience for pointer users.
 */
export function Footnote({ children, note, label = 'Footnote', marker = true, terms = [] }: Props) {
  const { open, toggle, containerRef, popupId } = usePopup<HTMLSpanElement>();
  const popupRef = useRef<HTMLSpanElement>(null);
  useKeepInWindow(popupRef, open);

  // One handler for the whole unit. Clicks on the ♪ button land here too, as
  // does pressing Enter or Space on it, since those fire a click that bubbles.
  const onClick = (event: MouseEvent) => {
    const target = event.target as Element;

    // Clicks inside the open note shouldn't close it.
    if (target.closest('.detail-body')) {
      return;
    }

    // Links and glossary terms within the anchored text keep their own behavior.
    const control = target.closest('a, button');
    if (control && !control.classList.contains('footnote-marker') && !control.classList.contains('footnote-text')) {
      return;
    }

    // Don't toggle when the reader is selecting text.
    if (!window.getSelection()?.isCollapsed) {
      return;
    }

    toggle();
  };

  const popup = { 'aria-expanded': open, 'aria-controls': open ? popupId : undefined };

  return (
    <span className="footnote" ref={containerRef} data-open={open || undefined} onClick={onClick}>
      {marker ? (
        children
      ) : (
        // No ♪: the text is the button, so keyboard and screen readers still get one control.
        <button type="button" className="footnote-text" {...popup}>
          {children}
          <span className="visually-hidden"> ({label.toLowerCase()})</span>
        </button>
      )}
      <span className="inline-detail">
        {marker && (
          <button type="button" className="footnote-marker" aria-label={label} {...popup}>
            <span aria-hidden="true">♪</span>
          </button>
        )}

        {open && (
          <span id={popupId} className="detail-body" ref={popupRef}>
            <DetailTrail label={label}>
              {note}
              {terms.length > 0 && <GlossaryLinks termIds={terms} />}
            </DetailTrail>
          </span>
        )}
      </span>
    </span>
  );
}
