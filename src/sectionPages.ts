/**
 * The story split into pages, one per section, for reading a section at a
 * time (see SectionReader), the site's main way of reading it. A new page starts at each of the story's parts
 * (Notion's top-level headings) and sections (the next level down), so a
 * part's page holds its introduction, before its first section. Anything
 * before the first heading is the opening page.
 *
 * A part marked "Flatten:" in Notion is one page: its sections stay on it,
 * as headings, rather than starting pages of their own.
 */

import { isLeftOut } from './unreleased';
import type { Block } from './model';
import { textOf, type StoryLinks } from './storyLinks';

export type SectionPage = {
  /** In its URL: the anchor of the heading it starts with, or "start" for the opening. */
  id: string;
  title: string;

  /** The part a section belongs to, e.g. "Part 4: Notation"; none for a part's own page. */
  partTitle: string | null;

  blocks: Block[];
};

export const START_PAGE = 'start';

/** The glossary's page, at /glossary/: not one of the story's sections, and outside their order. */
export const GLOSSARY_PAGE = 'glossary';

/** The full table of contents, at /contents/: every part and section, with what each is about. */
export const CONTENTS_PAGE = 'contents';

/**
 * The page for an address that isn't one of the site's (dist/404.html, which
 * Cloudflare serves for any of them). Any unknown page ID shows it too.
 */
export const NOT_FOUND_PAGE = '404';

export function sectionPages(blocks: Block[], links: Pick<StoryLinks, 'anchorFor'>, storyTitle: string): SectionPage[] {
  const pages: SectionPage[] = [{ id: START_PAGE, title: storyTitle, partTitle: null, blocks: [] }];
  let partTitle: string | null = null;
  let isFlattened = false; // in a part that's one page

  for (const block of blocks) {
    const anchor = links.anchorFor(block.id);
    const isPart = block.type === 'heading_1';
    // A section left out (unreleased), or in a flattened part, stays on its part's page.
    const isSection = block.type === 'heading_2' && !isLeftOut(block) && !isFlattened;

    if ((isPart || isSection) && anchor) {
      const title = textOf(block).trim();
      if (isPart) {
        partTitle = title;
        isFlattened = block.flatten === true;
      }
      pages.push({ id: anchor, title, partTitle: isPart ? null : partTitle, blocks: [] });
    }

    pages[pages.length - 1].blocks.push(block);
  }

  // A divider closing a page (as before a new part in Notion) has nothing left to divide.
  for (const page of pages) {
    if (page.blocks.at(-1)?.type === 'divider') {
      page.blocks.pop();
    }
  }

  // No opening page if the story starts with a heading.
  return pages[0].blocks.length > 0 ? pages : pages.slice(1);
}

/** Which page each anchor in the story is on, e.g. a heading's or a linked block's. */
export function pagesByAnchor(pages: SectionPage[], links: Pick<StoryLinks, 'anchorFor'>): Map<string, string> {
  const byAnchor = new Map<string, string>();

  const visit = (list: Block[], page: string) => {
    for (const block of list) {
      const anchor = links.anchorFor(block.id);
      if (anchor) {
        byAnchor.set(anchor, page);
      }
      visit(block.children ?? [], page);
    }
  };
  for (const page of pages) {
    visit(page.blocks, page.id);
  }

  return byAnchor;
}

/** The address of a page, e.g. "/hertz-and-cents/", and of a place on it, with "#anchor". */
export function pageHref(page: string, anchor?: string): string {
  const path = page === START_PAGE ? '/' : `/${encodeURIComponent(page)}/`;
  return `${path}${anchor && anchor !== page ? `#${anchor}` : ''}`;
}

/** The page an address's path names, e.g. "hertz-and-cents" for "/hertz-and-cents/"; null for "/". */
export function pageIdFromPath(pathname: string): string | null {
  const id = decodeURIComponent(pathname.replace(/^\/+|\/+$/g, ''));
  return id === '' ? null : id;
}

/** A page's title in the browser. */
export function pageTitle(page: SectionPage, storyTitle: string): string {
  return page.id === START_PAGE ? storyTitle : `${page.title} · ${storyTitle}`;
}

/** The whole story on one page, at a place in it. */
export function allOnOnePageHref(anchor?: string): string {
  return `/all/${anchor ? `#${anchor}` : ''}`;
}
