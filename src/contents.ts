/**
 * The story's table of contents: its parts (Notion's top-level headings),
 * each with its sections (the next level down), and where each one is.
 * Lower headings, and anything before the first part, are left out.
 */

import type { Block } from './model';
import { textOf, type StoryLinks } from './storyLinks';

export type ContentsEntry = { title: string; anchor: string };

export type ContentsPart = ContentsEntry & { sections: ContentsEntry[] };

export function storyContents(blocks: Block[], links: Pick<StoryLinks, 'anchorFor'>): ContentsPart[] {
  const parts: ContentsPart[] = [];

  const visit = (list: Block[]) => {
    for (const block of list) {
      const anchor = links.anchorFor(block.id);
      const title = textOf(block).trim();

      if (block.type === 'heading_1' && anchor && title) {
        parts.push({ title, anchor, sections: [] });
      } else if (block.type === 'heading_2' && anchor && title) {
        parts[parts.length - 1]?.sections.push({ title, anchor });
      }

      // Headings can sit inside columns, toggles and the like.
      visit(block.children ?? []);
    }
  };
  visit(blocks);

  return parts;
}
