/**
 * The table of contents in the site header. It starts with the story's
 * parts. Choosing a part with sections shows them, with a way back to the
 * parts and a link to the part's own start; choosing any heading jumps there
 * and closes the menu.
 */

import { useState } from 'react';

import type { ContentsPart } from './contents';
import { HeaderMenu } from './HeaderMenu';

export function ContentsMenu({
  parts,
  hrefFor = (anchor) => `#${anchor}`,
}: {
  parts: ContentsPart[];

  /** Where a heading is, by its anchor: on this page by default, or e.g. on its own page. */
  hrefFor?: (anchor: string) => string;
}) {
  if (parts.length === 0) {
    return null;
  }

  return (
    <HeaderMenu label="Contents" icon={<ContentsIcon />}>
      {(close) => <ContentsPanel parts={parts} onJump={close} hrefFor={hrefFor} />}
    </HeaderMenu>
  );
}

/** The menu's panel: the parts, or one part's sections. */
export function ContentsPanel({
  parts,
  onJump,
  initialPart = null,
  hrefFor = (anchor) => `#${anchor}`,
}: {
  parts: ContentsPart[];
  onJump?: () => void;
  hrefFor?: (anchor: string) => string;

  /** Which part's sections to show at first (for tests); by default, the list of parts. */
  initialPart?: number | null;
}) {
  const [openPart, setOpenPart] = useState<number | null>(initialPart);
  const part = openPart === null ? null : parts[openPart];

  if (part) {
    return (
      <nav aria-label={`Sections of ${part.title}`}>
        <button type="button" className="header-menu-item contents-back" onClick={() => setOpenPart(null)}>
          <span aria-hidden="true">‹</span> All parts
        </button>
        <a href={hrefFor(part.anchor)} className="header-menu-item contents-part-start" onClick={onJump}>
          {part.title}
        </a>
        <ul className="header-menu-list contents-sections">
          {part.sections.map((section) => (
            <li key={section.anchor}>
              <a href={hrefFor(section.anchor)} className="header-menu-item" onClick={onJump}>
                {section.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <nav aria-label="Parts of the story">
      <ul className="header-menu-list">
        {parts.map((each, index) => (
          <li key={each.anchor}>
            {/* A part with sections opens them; one without jumps straight there. */}
            {each.sections.length > 0 ? (
              <button
                type="button"
                className="header-menu-item contents-part"
                aria-label={`${each.title}: ${each.sections.length} sections`}
                onClick={() => setOpenPart(index)}
              >
                <span>{each.title}</span>
                <span className="contents-count" aria-hidden="true">
                  {each.sections.length} ›
                </span>
              </button>
            ) : (
              <a href={hrefFor(each.anchor)} className="header-menu-item" onClick={onJump}>
                {each.title}
              </a>
            )}
          </li>
        ))}
      </ul>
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
