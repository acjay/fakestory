/**
 * Links into Notion for the import's problems and notes, so each one opens
 * the block or comment it's about. Messages name blocks and discussions by
 * ID; this finds those IDs and adds a link for each one it can place.
 */
import type { Block } from '../src/model.ts';
import { withExamples } from '../src/regex.ts';
import { isSubpageBlock } from '../src/subpageBlocks.ts';
import { normalizeId } from './anchors.ts';

// A Notion ID, with or without dashes.
const NOTION_ID = withExamples(
  /\b(?<id>[0-9a-f]{32}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/gi,
  {
    matches: {
      'block 1125fa8ff6f580d2827ce8cbf848e83a:': { id: '1125fa8ff6f580d2827ce8cbf848e83a' },
      'Image 965fc5b8-e2dc-4c97-9ee5-82f68d17c408: no file': { id: '965fc5b8-e2dc-4c97-9ee5-82f68d17c408' },
    },
    rejects: ['965fc5b8', 'x1125fa8ff6f580d2827ce8cbf848e83a'],
  },
);

export interface NotionPlaces {
  /** The page each block is on: the story's page, or a subpage embedded in it. Normalized IDs. */
  pageOfBlock: Map<string, string>;
  /** The block each discussion (comment thread) is on. Normalized IDs. */
  blockOfDiscussion: Map<string, string>;
}

/** Where every block and discussion lives, from the block tree and the comments. */
export function notionPlaces(
  pageId: string,
  blocks: Block[],
  comments: { discussion_id: string; block_id: string }[],
): NotionPlaces {
  const pageOfBlock = new Map<string, string>();

  const visit = (tree: Block[], page: string) => {
    for (const block of tree) {
      pageOfBlock.set(normalizeId(block.id), page);

      // A subpage's own blocks are on that page, not the story's.
      visit(block.children ?? [], isSubpageBlock(block) ? normalizeId(block.id) : page);
    }
  };
  visit(blocks, normalizeId(pageId));

  const blockOfDiscussion = new Map(
    comments.map((comment) => [normalizeId(comment.discussion_id), normalizeId(comment.block_id)]),
  );

  return { pageOfBlock, blockOfDiscussion };
}

/**
 * The message, followed by a link for each block or discussion it names.
 * A discussion's link opens its comment, so its block needs no link of its own.
 */
export function withNotionLinks(message: string, places: NotionPlaces): string {
  const ids = [...message.matchAll(NOTION_ID)].map((match) => normalizeId(match.groups!.id));
  const linkedBlocks = new Set(ids.map((id) => places.blockOfDiscussion.get(id)).filter(Boolean));
  const links: string[] = [];

  for (const id of new Set(ids)) {
    const discussionBlock = places.blockOfDiscussion.get(id);

    if (discussionBlock && places.pageOfBlock.has(discussionBlock)) {
      links.push(`https://www.notion.so/${places.pageOfBlock.get(discussionBlock)}?d=${id}#${discussionBlock}`);
    } else if (places.pageOfBlock.has(id) && !linkedBlocks.has(id)) {
      links.push(`https://www.notion.so/${places.pageOfBlock.get(id)}#${id}`);
    }
  }

  return [message, ...links.map((link) => `  ${link}`)].join('\n');
}

/** A link to a block in Notion, or null if it isn't in the story. */
export function blockLink(blockId: string, places: NotionPlaces): string | null {
  const id = normalizeId(blockId);
  const page = places.pageOfBlock.get(id);
  return page ? `https://www.notion.so/${page}#${id}` : null;
}
