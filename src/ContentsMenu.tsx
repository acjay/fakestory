/**
 * The main menu in the site header. Its top level has a link to the full
 * table of contents and, beside it, a button for the story's parts; then the
 * other ways in (the glossary, the other way of reading, "About…"); then the
 * demos and a way to get in touch. Choosing a part with sections shows them,
 * with a way back and a link to the part's own start. It always opens at the
 * top level; the part being read is marked in the parts, and the page being
 * read in its part's sections.
 */

import { useState } from 'react';

import type { ContentsPart } from './contents';
import { MenuLinks } from './HeaderLinks';
import { HeaderMenu } from './HeaderMenu';

/** A link below the table of contents and the parts, e.g. to the other way of reading the story, or the glossary. */
export type ContentsFooter = { href: string; label: string };

type ContentsProps = {
  parts: ContentsPart[];

  /** Where a heading is, by its anchor: on this page by default, or e.g. on its own page. */
  hrefFor?: (anchor: string) => string;

  /** The anchor of the page being read, if it's one of the headings: its part and it are marked. */
  current?: string | null;

  footer?: ContentsFooter[];

  /** The full table of contents' page, if there is one. */
  contentsHref?: string;
};

export function ContentsMenu(props: ContentsProps) {
  return (
    <HeaderMenu label="Menu" icon={<ContentsIcon />}>
      {(close) => <ContentsPanel {...props} onJump={close} />}
    </HeaderMenu>
  );
}

/** Which level of the menu is showing: the top, the parts, or one part's sections (by its index). */
type View = 'top' | 'parts' | number;

/** The menu's panel. */
export function ContentsPanel({
  parts,
  onJump,
  hrefFor = (anchor) => `#${anchor}`,
  current = null,
  footer = [],
  contentsHref,
  initialView = 'top',
}: ContentsProps & { onJump?: () => void; initialView?: View }) {
  const [view, setView] = useState<View>(initialView);

  // The part being read, if any: marked among the parts.
  const currentPart = parts.findIndex(
    (part) => part.anchor === current || part.sections.some((section) => section.anchor === current),
  );
  // Unreleased parts, and parts without sections, go straight to their page.
  const canOpen = (index: number) => parts[index].sections.length > 0 && !parts[index].unreleased;

  // The current page's link is marked, for sight and for screen readers.
  const marked = (anchor: string) => ({
    className: `header-menu-item${anchor === current ? ' is-current' : ''}`,
    'aria-current': anchor === current ? ('page' as const) : undefined,
  });

  if (typeof view === 'number') {
    const part = parts[view];
    return (
      <nav aria-label={`Sections of ${part.title}`}>
        <button type="button" className="header-menu-item contents-back" onClick={() => setView('parts')}>
          <span aria-hidden="true">‹</span> All parts
        </button>
        <a
          href={hrefFor(part.anchor)}
          className={`header-menu-item contents-part-start${part.anchor === current ? ' is-current' : ''}`}
          aria-current={part.anchor === current ? 'page' : undefined}
          title={part.summary}
          onClick={onJump}
        >
          {part.title}
        </a>
        <ul className="header-menu-list contents-sections">
          {part.sections.map((section) => (
            <li key={section.anchor}>
              <a href={hrefFor(section.anchor)} title={section.summary} onClick={onJump} {...marked(section.anchor)}>
                {section.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  if (view === 'parts') {
    return (
      <nav aria-label="Parts of the story">
        <button type="button" className="header-menu-item contents-back" onClick={() => setView('top')}>
          <span aria-hidden="true">‹</span> Menu
        </button>
        <ul className="header-menu-list">
          {parts.map((each, index) => {
            const here = index === currentPart;
            // The part being read: marked, and said, as "you're here".
            const hereMark = here && <span className="contents-here" aria-hidden="true" title="You’re here" />;
            return (
              <li key={each.anchor}>
                {canOpen(index) ? (
                  <button
                    type="button"
                    className={`header-menu-item contents-part${here ? ' is-current' : ''}`}
                    aria-label={`${each.title}: ${each.sections.length} sections${here ? ', you’re here' : ''}`}
                    title={each.summary}
                    onClick={() => setView(index)}
                  >
                    <span className="contents-part-title">
                      {hereMark}
                      {each.title}
                    </span>
                    <span className="contents-count" aria-hidden="true">
                      {each.sections.length} ›
                    </span>
                  </button>
                ) : (
                  <a href={hrefFor(each.anchor)} title={each.summary} onClick={onJump} {...marked(each.anchor)}>
                    <span className="contents-part-title">
                      {hereMark}
                      {each.title}
                    </span>
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  return (
    <nav aria-label="Menu">
      {/* The full outline, and beside it, the parts a step further in. */}
      <div className="contents-top">
        {contentsHref && (
          <a href={contentsHref} className="header-menu-item contents-top-outline" onClick={onJump}>
            Table of contents
          </a>
        )}
        {parts.length > 0 && (
          <button
            type="button"
            className="header-menu-item contents-top-parts"
            aria-label="Parts"
            title="Parts"
            onClick={() => setView('parts')}
          >
            <span aria-hidden="true">›</span>
          </button>
        )}
      </div>
      {footer.length > 0 && (
        <ul className="header-menu-list contents-footer">
          {footer.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="header-menu-item" onClick={onJump}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      )}
      <MenuLinks onFollow={onJump} />
    </nav>
  );
}

/** A bulleted list, from Lucide's "list" (ISC). */
function ContentsIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 12h.01" />
      <path d="M3 18h.01" />
      <path d="M3 6h.01" />
      <path d="M8 12h13" />
      <path d="M8 18h13" />
      <path d="M8 6h13" />
    </svg>
  );
}
