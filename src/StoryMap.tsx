/**
 * Where you are in the story, at the top of each page: a row of pills, one
 * per part, each as long as the part has pages. The part you're in is open,
 * with its title and a dot for each of its pages, yours ringed. The others
 * open a little on hover (or focus) to show their dots, and pointing at a
 * dot or a pill drops down its title, so you can see what's before and after
 * without leaving the page. On narrow screens, it's a line of text and a bar
 * of how far through the story you are instead.
 */

import type { CSSProperties } from 'react';

import type { SectionPage } from './sectionPages';
import { pageHref, START_PAGE } from './sectionPages';

/** A part and its pages: its own page (its introduction), then its sections'. */
export type MapPart = { title: string; pages: { id: string; title: string }[] };

/** The story's pages grouped by part, leaving out the opening page, which comes before them all. */
export function storyMap(pages: SectionPage[]): MapPart[] {
  const parts: MapPart[] = [];

  for (const page of pages) {
    if (page.id === START_PAGE) {
      continue;
    }

    // A page with no part is a part's own page, starting the next part.
    if (page.partTitle === null || parts.length === 0) {
      parts.push({ title: page.title, pages: [] });
    }
    parts[parts.length - 1].pages.push({ id: page.id, title: page.title });
  }

  return parts;
}

export function StoryMap({ parts, current }: { parts: MapPart[]; current: string }) {
  const allPages = parts.flatMap((part) => part.pages);
  const currentIndex = allPages.findIndex((page) => page.id === current);
  const currentPart = parts.find((part) => part.pages.some((page) => page.id === current));
  const inPart = currentPart ? currentPart.pages.findIndex((page) => page.id === current) : -1;

  // How far through the story: none on the opening page, all of it on the last.
  const progress = currentIndex < 0 ? 0 : (currentIndex + 1) / allPages.length;

  return (
    <nav className="story-map" aria-label="Where you are in the story">
      {/* Wide screens: a pill for each part. */}
      <ol className="story-map-parts">
        {parts.map((part) => {
          const isCurrent = part === currentPart;
          return (
            <li
              key={part.pages[0].id}
              className={`story-map-part${isCurrent ? ' is-current' : ''}`}
              // Each part as long as it has pages, closed, so you see how much is left.
              style={{ '--pages': part.pages.length } as CSSProperties}
            >
              <a
                className="story-map-pill"
                href={pageHref(part.pages[0].id)}
                aria-label={part.title}
                aria-current={isCurrent && inPart === 0 ? 'page' : undefined}
              >
                {/* The part you're in shows its title. */}
                {isCurrent && <span className="story-map-title">{part.title}</span>}
              </a>

              {/* The others drop theirs down when pointed at, unless it's at one of their pages. */}
              {!isCurrent && (
                <span className="story-map-tip is-part" aria-hidden="true">
                  {part.title}
                </span>
              )}

              {/* A dot for each page in the part: its introduction, then its sections. */}
              <span className="story-map-dots">
                {part.pages.map((page) => (
                  <a
                    key={page.id}
                    className={`story-map-dot${page.id === current ? ' is-here' : ''}`}
                    href={pageHref(page.id)}
                    aria-label={page.title}
                    aria-current={page.id === current ? 'page' : undefined}
                    // Only the part you're in is in the tab order, to keep it short.
                    tabIndex={isCurrent ? undefined : -1}
                  >
                    <span className="story-map-tip" aria-hidden="true">
                      {page.title}
                    </span>
                  </a>
                ))}
              </span>
            </li>
          );
        })}
      </ol>

      {/* Narrow screens: the part, where you are in it, and a bar for the whole story. */}
      <div className="story-map-compact" aria-hidden="true">
        <p className="story-map-compact-text">
          {currentPart ? (
            <>
              <strong>{currentPart.title}</strong>
              {currentPart.pages.length > 1 && (
                <span>
                  {' '}
                  · {inPart + 1} of {currentPart.pages.length}
                </span>
              )}
            </>
          ) : (
            <strong>Start</strong>
          )}
        </p>
        <div className="story-map-bar">
          <div className="story-map-bar-fill" style={{ width: `${progress * 100}%` }} />
        </div>
      </div>
    </nav>
  );
}
