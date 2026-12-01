/**
 * How a subpage looks in the block tree: a `child_page` block, its content
 * as the block's children. Kept apart from subpages.ts, with no imports, so
 * the import scripts can use it under Node.
 */

import type { Block } from './model.ts';

/** A page embedded in the story's page in Notion. */
export function isSubpageBlock(block: Block): boolean {
  return block.type === 'child_page';
}

/** A subpage's title, as Notion gives it, e.g. "About the Fake Story of Music". */
export function subpageTitle(block: Block): string {
  const data = block.child_page as { title?: string } | undefined;
  return data?.title?.trim() || 'Untitled';
}
