/**
 * Where you are in the story, at the top of each page: a row of pills, one
 * per part. The part you're in is open, with its title and a dot for each of
 * its pages, yours ringed. The others are small closed pills, all alike,
 * that open the same way on hover (or focus). Pointing at a dot opens the
 * pill downward, like a tab, onto a panel with its section's title and first
 * line, so you can see what's before and after without leaving the page. On narrow screens, it's a line of text and a bar
 * of how far through the story you are instead.
 */

import type { SectionPage } from './sectionPages';
import { pageHref, START_PAGE } from './sectionPages';
import { summaryOf } from './shareTags';

/** A part and its pages: its own page (its introduction), then its sections', each with its first line. */
export type MapPart = { title: string; pages: { id: string; title: string; summary?: string }[] };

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
    const summary = summaryOf(page.blocks);
    parts[parts.length - 1].pages.push({ id: page.id, title: page.title, ...(summary ? { summary } : {}) });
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
            <li key={part.pages[0].id} className={`story-map-part${isCurrent ? ' is-current' : ''}`}>
              <a
                className="story-map-pill"
                href={pageHref(part.pages[0].id)}
                aria-label={part.title}
                aria-current={isCurrent && inPart === 0 ? 'page' : undefined}
              >
                {/* Its title: shown in the part you're in, and in the others once they open. */}
                <span className="story-map-title">{part.title}</span>
              </a>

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
                    {/* Under the pill, as if the pill were its tab: what the section is. */}
                    <span className="story-map-panel" aria-hidden="true">
                      <strong className="story-map-panel-title">{page.title}</strong>
                      {page.summary && <span className="story-map-panel-summary">{page.summary}</span>}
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
