/**
 * Unreleased parts: the author comments "Unreleased:" on a part's
 * or a section's heading in Notion (on words in it), and the import sets
 * `unreleased` on that heading. The site then shows the part's introduction and a "Coming
 * soon" callout, leaving its sections out of production (src/unreleased.ts).
 *
 * Like footnotes, only the first comment of an open discussion counts, so
 * resolving the comment releases the part.
 */

import type { Block } from '../src/model.ts';
import { firstComments, indexBlocks, type MarkdownAnchor, type NotionComment } from './footnotes.ts';

const UNRELEASED = /^unreleased\s*:/i;

/** The discussions that mark a part or section as unreleased. */
export function selectUnreleased(comments: NotionComment[]): Set<string> {
  const ids = new Set<string>();
  for (const [id, comment] of firstComments(comments)) {
    if (
      UNRELEASED.test(
        comment.rich_text
          .map((run) => run.plain_text)
          .join('')
          .trim(),
      )
    ) {
      ids.add(id);
    }
  }
  return ids;
}

export type UnreleasedResult = {
  /** A copy of the block tree with `unreleased` set on the marked parts' headings. */
  blocks: Block[];

  /** How many parts and sections are unreleased. */
  count: number;

  /** Comments that couldn't mark a part, by ID only. */
  problems: string[];
};

/** Mark each part or section whose heading has an "Unreleased:" comment. */
export function markUnreleased(blocks: Block[], anchors: MarkdownAnchor[], ids: Set<string>): UnreleasedResult {
  const tree = structuredClone(blocks);
  const blocksById = indexBlocks(tree);
  const problems: string[] = [];
  const found = new Set<string>();
  let count = 0;

  for (const anchor of anchors) {
    for (const id of anchor.discussionIds.filter((discussionId) => ids.has(discussionId))) {
      found.add(id);
      const block = blocksById.get(anchor.blockId);

      // Only a part or a section (a top-level heading) can be unreleased.
      if (!block || (block.type !== 'heading_1' && block.type !== 'heading_2') || !tree.includes(block)) {
        problems.push(`"Unreleased:" ${id} in block ${anchor.blockId}: not on a part's or a section's heading.`);
      } else if (!block.unreleased) {
        block.unreleased = true;
        count++;
      }
    }
  }

  // E.g. a comment on the heading as a block, rather than on words in it.
  for (const id of ids) {
    if (!found.has(id)) {
      problems.push(`"Unreleased:" ${id}: no anchored text found in the page Markdown.`);
    }
  }

  return { blocks: tree, count, problems };
}
