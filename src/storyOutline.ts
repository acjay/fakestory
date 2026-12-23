/**
 * The story outline: the story's pages grouped into its parts, in order. The
 * story map draws it as a row of pills, and the header's progress bar uses it
 * to say how far through the story a page is.
 *
 * The opening page is not in the outline: it comes before every part.
 */

import type { SectionPage } from './sectionPages';
import { START_PAGE } from './sectionPages';
import { summaryOf } from './shareTags';

/** A reference to a page: its ID, for its address, and its title. */
export type PageReference = { id: string; title: string };

/** A page in the outline, with its first line, for the story map's dropdown to show. */
export type OutlinePage = PageReference & { summary?: string };

/**
 * A part of the story and its pages. The first page is the part's own page (its introduction),
 * and the rest are its sections, in order.
 */
export type OutlinePart = { title: string; pages: OutlinePage[] };

/** The story's parts, in order. */
export type StoryOutline = { parts: OutlinePart[] };

/** Builds the outline from the story's pages, leaving out the opening page. */
export function storyOutline(pages: SectionPage[]): StoryOutline {
  const parts: OutlinePart[] = [];

  for (const page of pages) {
    if (page.id === START_PAGE) {
      continue;
    }

    // A page with no part is a part's own page, so it starts the next part.
    if (page.partTitle === null || parts.length === 0) {
      parts.push({ title: page.title, pages: [] });
    }

    const summary = summaryOf(page.blocks);
    const outlinePage: OutlinePage = { id: page.id, title: page.title, ...(summary ? { summary } : {}) };
    const lastPart = parts[parts.length - 1];
    lastPart.pages.push(outlinePage);
  }

  return { parts };
}

/**
 * How far through the story a page is, from 0 to 1: 0 on the opening page (which is not in the
 * outline), and 1 on the last page.
 */
export function storyProgress(outline: StoryOutline, currentPageId: string): number {
  const allPages = outline.parts.flatMap((part) => part.pages);
  const index = allPages.findIndex((page) => page.id === currentPageId);
  return index < 0 ? 0 : (index + 1) / allPages.length;
}
