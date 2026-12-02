/**
 * The story's table of contents: its parts (Notion's top-level headings),
 * each with its sections (the next level down), where each one is, and the
 * first line of what it's about. Lower headings, and anything before the
 * first part, are left out, as are the sections of a part that's one page
 * ("Flatten:" in Notion).
 */

import type { Block } from './model';
import { sectionPages } from './sectionPages';
import { isLeftOut } from './unreleased';
import { summaryOf } from './shareTags';
import { textOf, type StoryLinks } from './storyLinks';

export type ContentsEntry = {
  title: string;
  anchor: string;

  /** The first sentence of its page (see `summaryOf`), if it has one. */
  summary?: string;
};

export type ContentsPart = ContentsEntry & {
  sections: ContentsEntry[];

  /** Marked "Unreleased:", its sections hidden: it's listed on its own. Not when they're showing, for review. */
  unreleased?: boolean;
};

export function storyContents(blocks: Block[], links: Pick<StoryLinks, 'anchorFor'>): ContentsPart[] {
  // Each page's summary, by the anchor of the heading it starts with.
  const summaries = new Map(sectionPages(blocks, links, '').map((page) => [page.id, summaryOf(page.blocks)]));
  const entry = (title: string, anchor: string): ContentsEntry => {
    const summary = summaries.get(anchor);
    return { title, anchor, ...(summary ? { summary } : {}) };
  };

  const parts: ContentsPart[] = [];
  let isFlattened = false; // in a part that's one page: its sections aren't listed

  const visit = (list: Block[]) => {
    for (const block of list) {
      const anchor = links.anchorFor(block.id);
      const title = textOf(block).trim();

      if (block.type === 'heading_1' && anchor && title) {
        parts.push({ ...entry(title, anchor), sections: [] });
        isFlattened = block.flatten === true;
      } else if (block.type === 'heading_2' && anchor && title && !isFlattened) {
        const part = parts[parts.length - 1];
        part?.sections.push(entry(title, anchor));

        // An unreleased part's sections are left out, unless they're showing for review.
        if (part && isLeftOut(block)) {
          part.unreleased = true;
        }
      }

      // Headings can sit inside columns, toggles and the like.
      visit(block.children ?? []);
    }
  };
  visit(blocks);

  return parts;
}
