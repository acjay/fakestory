/**
 * The table of contents in the site header. It starts with the story's
 * parts. Choosing a part with sections shows them, with a way back to the
 * parts and a link to the part's own start; choosing any heading jumps there
 * and closes the menu. Reading a section at a time, it opens on the current
 * page's part, with that page marked.
 */

import { useState } from 'react';

import type { ContentsPart } from './contents';
import { HeaderMenu } from './HeaderMenu';

/** A link at the foot of the menu, e.g. to the other way of reading the story, or the glossary. */
export type ContentsFooter = { href: string; label: string };

type ContentsProps = {
  parts: ContentsPart[];

  /** Where a heading is, by its anchor: on this page by default, or e.g. on its own page. */
  hrefFor?: (anchor: string) => string;

  /** The anchor of the page being read, if it's one of the headings: its part opens, and it's marked. */
  current?: string | null;

  footer?: ContentsFooter[];

  /** The full table of contents' page, listed first, if there is one. */
  contentsHref?: string;
};

export function ContentsMenu(props: ContentsProps) {
  if (props.parts.length === 0) {
    return null;
  }

  return (
    <HeaderMenu label="Contents" icon={<ContentsIcon />}>
      {(close) => <ContentsPanel {...props} onJump={close} />}
    </HeaderMenu>
  );
}

/** The menu's panel: the parts, or one part's sections, and the footer's links. */
export function ContentsPanel({
  parts,
  onJump,
  hrefFor = (anchor) => `#${anchor}`,
  current = null,
  footer = [],
  contentsHref,
}: ContentsProps & { onJump?: () => void }) {
  // Open on the current page's part, if there is one, unless it's unreleased: those don't open.
  const currentPart = parts.findIndex(
    (part) => part.anchor === current || part.sections.some((section) => section.anchor === current),
  );
  const canOpen = (index: number) => index !== -1 && parts[index].sections.length > 0 && !parts[index].unreleased;
  const [openPart, setOpenPart] = useState<number | null>(canOpen(currentPart) ? currentPart : null);
  const part = openPart === null ? null : parts[openPart];

  // The current page's link is marked, for sight and for screen readers.
  const marked = (anchor: string) => ({
    className: `header-menu-item${anchor === current ? ' is-current' : ''}`,
    'aria-current': anchor === current ? ('page' as const) : undefined,
  });

  const footerLink = footer.length > 0 && (
    <ul className="header-menu-list contents-footer">
      {footer.map((link) => (
        <li key={link.href}>
          <a href={link.href} className="header-menu-item" onClick={onJump}>
            {link.label}
          </a>
        </li>
      ))}
    </ul>
  );

  if (part) {
    return (
      <nav aria-label={`Sections of ${part.title}`}>
        <button type="button" className="header-menu-item contents-back" onClick={() => setOpenPart(null)}>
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
        {footerLink}
      </nav>
    );
  }

  return (
    <nav aria-label="Parts of the story">
      {/* The whole outline, with what each part and section is about. */}
      {contentsHref && (
        <ul className="header-menu-list contents-outline-link">
          <li>
            <a href={contentsHref} className="header-menu-item" onClick={onJump}>
              Table of contents
            </a>
          </li>
        </ul>
      )}
      <ul className="header-menu-list">
        {parts.map((each, index) => (
          <li key={each.anchor}>
            {/* A part with sections opens them; one without, or unreleased, goes straight to its page. */}
            {canOpen(index) ? (
              <button
                type="button"
                className={`header-menu-item contents-part${index === currentPart ? ' is-current' : ''}`}
                aria-label={`${each.title}: ${each.sections.length} sections`}
                title={each.summary}
                onClick={() => setOpenPart(index)}
              >
                <span>{each.title}</span>
                <span className="contents-count" aria-hidden="true">
                  {each.sections.length} ›
                </span>
              </button>
            ) : (
              <a href={hrefFor(each.anchor)} title={each.summary} onClick={onJump} {...marked(each.anchor)}>
                {each.title}
              </a>
            )}
          </li>
        ))}
      </ul>
      {footerLink}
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
