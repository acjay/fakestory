/**
 * Dynamic numbers: numbers in the story that follow the reader's base tone.
 *
 * The author comments on a number with "Dynamic: " and an expression, e.g.
 * "Dynamic: base tone + octave" on "400Hz". Like footnotes, only the first
 * comment of an open discussion counts. The import marks the anchored text's
 * runs with the expression (`RichText.dynamic`), and the reader recomputes
 * the number (see src/music/dynamicNumbers.ts).
 */

import type { Block, RichText } from '../src/model.ts';
import { dynamicProblem } from '../src/music/dynamicNumbers.ts';
import { firstComments, indexBlocks, markAnchor, type MarkdownAnchor, type NotionComment } from './footnotes.ts';

export const DYNAMIC_PREFIX = 'Dynamic: ';

/** The expression of each dynamic-number discussion, by discussion ID. */
export function selectDynamics(comments: NotionComment[]): Record<string, string> {
  const dynamics: Record<string, string> = {};
  for (const [id, comment] of firstComments(comments)) {
    const text = comment.rich_text.map((run) => run.plain_text).join('');

    if (text.startsWith(DYNAMIC_PREFIX)) {
      dynamics[id] = text.slice(DYNAMIC_PREFIX.length).trim();
    }
  }
  return dynamics;
}

export type DynamicResult = {
  /** A copy of the block tree with `dynamic` set on the marked runs. */
  blocks: Block[];

  /** How many numbers were marked. */
  count: number;

  /** Anything that couldn't be marked, or doesn't add up, by ID only. */
  problems: string[];
};

/**
 * Mark each dynamic number's text. An expression we don't understand, or one
 * that doesn't match the text at the default base tone, is a problem, so a
 * typo in Notion can't publish a wrong number.
 */
export function anchorDynamics(
  blocks: Block[],
  anchors: MarkdownAnchor[],
  dynamics: Record<string, string>,
): DynamicResult {
  const tree = structuredClone(blocks);
  const blocksById = indexBlocks(tree);
  const problems: string[] = [];
  const found = new Set<string>();
  let count = 0;

  for (const anchor of anchors) {
    for (const id of anchor.discussionIds.filter((discussionId) => discussionId in dynamics)) {
      const expression = dynamics[id];
      const where = `Dynamic number ${id} in block ${anchor.blockId}`;
      found.add(id);

      const problem =
        dynamicProblem(anchor.text ?? '', expression) ??
        markAnchor(blocksById.get(anchor.blockId), anchor, { key: 'dynamic', value: expression });
      if (problem) {
        problems.push(`${where}: ${problem}`);
      } else {
        count++;
      }
    }
  }

  // E.g. a "Dynamic: " comment on a whole block rather than on its number.
  for (const id of Object.keys(dynamics)) {
    if (!found.has(id)) {
      problems.push(`Dynamic number ${id}: no anchored text found in the page Markdown.`);
    }
  }

  return { blocks: tree, count, problems };
}

/** Every dynamic number's text in a tree, e.g. for counting. */
export function dynamicRuns(blocks: Block[]): RichText[] {
  return blocks.flatMap((block) => {
    const data = block[block.type] as { rich_text?: RichText[]; cells?: RichText[][] } | undefined;
    const runs = [...(data?.rich_text ?? []), ...(data?.cells?.flat() ?? [])];
    return [...runs.filter((run) => run.dynamic), ...dynamicRuns(block.children ?? [])];
  });
}
