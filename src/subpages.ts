/**
 * Subpages: pages the author embeds directly in the story's page in Notion,
 * e.g. "About the Fake Story of Music" at its end. They're left out of the
 * story itself, and each gets a page of its own, at its title's address
 * (e.g. /about-the-fake-story-of-music/), linked from the foot of the
 * contents menu.
 *
 * Only subpages at the top level of the story count. The import fetches
 * their content along with the story's, as the subpage block's children.
 */

import type { Block, Story, Subpage } from './model';
import { buildStoryLinks, slugify } from './storyLinks';
import { isSubpageBlock, subpageTitle } from './subpageBlocks';

export { isSubpageBlock, subpageTitle };

/** Addresses taken by the site's own pages and folders, which a subpage can't use. */
const RESERVED = new Set(['all', 'demos', 'glossary', 'contents', '404', 'start', 'assets']);

/**
 * The story without its subpages, and the subpages on their own. Their IDs
 * stay clear of the story's headings, whose anchors are the sections'
 * addresses, and of the site's own pages.
 */
export function withSubpages(story: Story): Story {
  if (story.subpages || !story.blocks.some(isSubpageBlock)) {
    return story;
  }

  const blocks = story.blocks.filter((block) => !isSubpageBlock(block));
  const taken = new Set([...RESERVED, ...headingAnchors(blocks)]);
  const subpages: Subpage[] = [];

  for (const block of story.blocks.filter(isSubpageBlock)) {
    const title = subpageTitle(block);
    let id = slugify(title);
    for (let n = 2; taken.has(id); n++) {
      id = `${slugify(title)}-${n}`;
    }
    taken.add(id);
    subpages.push({ id, title, blocks: block.children ?? [] });
  }

  return { ...story, blocks, subpages };
}

/** Every heading's anchor in a tree. */
function headingAnchors(blocks: Block[]): string[] {
  const links = buildStoryLinks(blocks);
  const anchors: string[] = [];
  const visit = (list: Block[]) => {
    for (const block of list) {
      const anchor = block.type.startsWith('heading_') ? links.anchorFor(block.id) : undefined;
      if (anchor) {
        anchors.push(anchor);
      }
      visit(block.children ?? []);
    }
  };
  visit(blocks);
  return anchors;
}
