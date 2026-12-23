/**
 * The story outline: the story's navigational structure, built once from its
 * pages. It answers the questions the reader's navigation asks about a page:
 * which part it is in, which pages come before and after it, and how far
 * through the story it is.
 *
 * It holds the pages in two views:
 *
 * - **Reading order:** every page, one after another, starting with the
 *   opening page. The previous and next links follow it.
 * - **Parts:** the pages grouped into the story's parts, which the story map
 *   draws as a row of pills. The opening page comes before every part, so it
 *   is in no part.
 *
 * Both views are indexed when the outline is built, so each question is a
 * lookup rather than a search.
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

/** Where a page is in the story's parts. */
export type OutlinePosition = {
  /** The part's index in the story. */
  part: number;
  /** The page's index in the part: 0 for the part's own page, 1 and up for its sections. */
  page: number;
};

/** Where a section is among its part's sections, e.g. "3 of 7". */
export type SectionNumber = {
  /** The section's number in its part, counting from 1. */
  number: number;
  /** How many sections the part has, not counting the part's own page. */
  count: number;
};

/** The story's navigational structure. See the module's comment. */
export class StoryOutline {
  /** The story's parts, in order, each with its pages. */
  readonly parts: readonly OutlinePart[];

  /** Every page in reading order, starting with the opening page. */
  private readonly pagesInOrder: readonly OutlinePage[];

  /** Each page's index in `pagesInOrder`, by page ID. */
  private readonly orderIndexById: ReadonlyMap<string, number>;

  /** Each page's position in the parts, by page ID. The opening page has none. */
  private readonly positionById: ReadonlyMap<string, OutlinePosition>;

  /** Each page's index among the pages in the parts (every page but the opening page), by page ID. */
  private readonly partsIndexById: ReadonlyMap<string, number>;

  /** Builds the outline from the story's pages, in reading order. */
  constructor(pages: readonly SectionPage[]) {
    const parts: OutlinePart[] = [];
    const pagesInOrder: OutlinePage[] = [];
    const positionById = new Map<string, OutlinePosition>();

    for (const page of pages) {
      const summary = summaryOf(page.blocks);
      const outlinePage: OutlinePage = { id: page.id, title: page.title, ...(summary ? { summary } : {}) };
      pagesInOrder.push(outlinePage);

      if (page.id === START_PAGE) {
        continue;
      }

      // A page with no part is a part's own page, so it starts the next part.
      if (page.partTitle === null || parts.length === 0) {
        parts.push({ title: page.title, pages: [] });
      }

      const lastPart = parts[parts.length - 1];
      positionById.set(page.id, { part: parts.length - 1, page: lastPart.pages.length });
      lastPart.pages.push(outlinePage);
    }

    this.parts = parts;
    this.pagesInOrder = pagesInOrder;
    this.orderIndexById = new Map(pagesInOrder.map((page, index) => [page.id, index]));
    this.positionById = positionById;
    this.partsIndexById = new Map([...positionById.keys()].map((id, index) => [id, index]));
  }

  /** The page at a position in the parts. */
  pageAt(position: OutlinePosition): OutlinePage {
    return this.parts[position.part].pages[position.page];
  }

  /** Where a page is in the parts, or null for the opening page or a page not in the story. */
  positionOf(pageId: string): OutlinePosition | null {
    return this.positionById.get(pageId) ?? null;
  }

  /**
   * The page before (`by` -1) or after (`by` 1) a page, in reading order. Returns undefined past
   * either end of the story, or for a page not in the story. The page before the first part's own
   * page is the opening page.
   */
  adjacentPage(pageId: string, by: 1 | -1): OutlinePage | undefined {
    const index = this.orderIndexById.get(pageId);
    return index === undefined ? undefined : this.pagesInOrder[index + by];
  }

  /**
   * How far through the story a page is, from 0 to 1: 0 on the opening page (or a page not in the
   * story), and 1 on the last page.
   */
  progress(pageId: string): number {
    const index = this.partsIndexById.get(pageId);
    return index === undefined ? 0 : (index + 1) / this.partsIndexById.size;
  }

  /** A section's number in its part, or null for a part's own page, the opening page, or a page not in the story. */
  sectionNumber(pageId: string): SectionNumber | null {
    const position = this.positionOf(pageId);
    if (!position || position.page === 0) {
      return null;
    }

    return { number: position.page, count: this.parts[position.part].pages.length - 1 };
  }
}
