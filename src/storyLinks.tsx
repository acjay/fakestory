/**
 * Links within the story. Notion writes them in forms that only work inside
 * Notion: a heading by name ("Part%201:%20Tones"), a block of the page
 * ("/p/<block id>", "/<page id>#<block id>", or a notion.so URL). Here they
 * become in-page links to the heading or block, e.g. "#part-1-tones".
 * Links to anything outside the story stay unlinked text.
 */

import { createContext, useContext } from 'react';

import type { Block, RichText } from './model';
import { withExamples } from './regex';

export type StoryLinks = {
  /** The in-page link for a Notion link, or undefined if it points outside the story. */
  resolve: (href: string | null | undefined) => string | undefined;

  /** The anchor (element ID) a block gets, if it has one: every heading, and any other block a link points to. */
  anchorFor: (blockId: string) => string | undefined;
};

const NO_LINKS: StoryLinks = { resolve: () => undefined, anchorFor: () => undefined };

const StoryLinksContext = createContext<StoryLinks>(NO_LINKS);

export const StoryLinksProvider = StoryLinksContext.Provider;

export function useStoryLinks(): StoryLinks {
  return useContext(StoryLinksContext);
}

/** A Notion block's ID, without dashes, anywhere in a link. */
const BLOCK_ID = withExamples(/[0-9a-f]{32}/g, {
  matches: {
    '/p/10d5fa8ff6f5800d929cd36ac94ac15f': '10d5fa8ff6f5800d929cd36ac94ac15f',
    'https://www.notion.so/Story-965fc5b8e2dc4c979ee582f68d17c408#10d5fa8ff6f5800d929cd36ac94ac15f':
      '965fc5b8e2dc4c979ee582f68d17c408',
  },
  rejects: ['Part%201:%20Tones', '10d5fa8f-f6f5-800d-929c-d36ac94ac15f'],
});

const normalize = (id: string) => id.replaceAll('-', '').toLowerCase();

/** "Part 1: Tones" → "part-1-tones". */
export function slugify(text: string): string {
  return (
    text
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '') || 'section'
  );
}

export function buildStoryLinks(blocks: Block[]): StoryLinks {
  const all = new Map<string, Block>();
  const headingAnchors = new Map<string, string>();
  const headingsByText = new Map<string, string>();
  const used = new Set<string>();

  // Every block, and a readable, unique anchor for every heading.
  const visit = (list: Block[]) => {
    for (const block of list) {
      const id = normalize(block.id);
      all.set(id, block);

      if (block.type.startsWith('heading_')) {
        const text = textOf(block);
        let anchor = slugify(text);
        for (let n = 2; used.has(anchor); n++) {
          anchor = `${slugify(text)}-${n}`;
        }
        used.add(anchor);
        headingAnchors.set(id, anchor);
        // A link by name goes to the first heading with that name, as in Notion.
        if (!headingsByText.has(text.trim().toLowerCase())) {
          headingsByText.set(text.trim().toLowerCase(), anchor);
        }
      }

      visit(block.children ?? []);
    }
  };
  visit(blocks);

  /** The block a Notion link points to, if it's in the story: the fragment's ID first, else the last ID in the path. */
  const targetOf = (href: string): string | undefined => {
    const [path, fragment = ''] = href.split('#');
    const ids = [...(fragment.match(BLOCK_ID) ?? []), ...(path.match(BLOCK_ID) ?? []).reverse()];
    return ids.find((id) => all.has(id));
  };

  // Blocks other than headings get an anchor only when a link points to them.
  const linkedBlocks = new Set<string>();
  for (const block of all.values()) {
    for (const run of runsOf(block)) {
      const target = run.href ? targetOf(run.href.toLowerCase()) : undefined;
      if (target && !headingAnchors.has(target)) {
        linkedBlocks.add(target);
      }
    }
  }

  const anchorFor = (blockId: string) => {
    const id = normalize(blockId);
    return headingAnchors.get(id) ?? (linkedBlocks.has(id) ? `block-${id}` : undefined);
  };

  const resolve = (href: string | null | undefined) => {
    if (!href) {
      return undefined;
    }

    const target = targetOf(href.toLowerCase());
    if (target) {
      const anchor = anchorFor(target);
      return anchor ? `#${anchor}` : undefined;
    }

    // A heading by name, as Notion writes links to a heading on the same page.
    if (!/^[a-z][a-z0-9+.-]*:|^\//i.test(href)) {
      let name = href;
      try {
        name = decodeURIComponent(href);
      } catch {
        // Not encoded: use as written.
      }
      const anchor = headingsByText.get(name.trim().toLowerCase());
      return anchor ? `#${anchor}` : undefined;
    }

    return undefined;
  };

  return { resolve, anchorFor };
}

export function textOf(block: Block): string {
  return runsOf(block)
    .map((run) => run.plain_text)
    .join('');
}

function runsOf(block: Block): RichText[] {
  const data = block[block.type] as { rich_text?: RichText[]; cells?: RichText[][]; caption?: RichText[] } | undefined;
  return [...(data?.rich_text ?? []), ...(data?.cells?.flat() ?? []), ...(data?.caption ?? [])];
}
