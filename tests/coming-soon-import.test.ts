import { describe, expect, it } from 'vitest';

import { markComingSoon, selectComingSoon } from '../scripts/comingSoon.ts';
import type { MarkdownAnchor, NotionComment } from '../scripts/footnotes.ts';
import type { Block } from '../src/model.ts';

const comment = (discussion: string, content: string): NotionComment => ({
  discussion_id: discussion,
  created_time: '2026-01-01T00:00:00Z',
  rich_text: [{ type: 'text', plain_text: content }],
});
const anchor = (discussion: string, blockId: string): MarkdownAnchor => ({
  blockId,
  discussionIds: [discussion],
  text: 'Part 4',
  occurrence: 0,
});
const blocks: Block[] = [
  { id: 'part4', type: 'heading_1', heading_1: { rich_text: [] } },
  { id: 'section', type: 'heading_2', heading_2: { rich_text: [] } },
  { id: 'paragraph', type: 'paragraph', paragraph: { rich_text: [] } },
];

describe('the "Unreleased:" import', () => {
  it('reads discussions that start with "Unreleased:", in any case', () => {
    const ids = selectComingSoon([
      comment('a', 'Unreleased:'),
      comment('b', 'unreleased : still polishing'),
      comment('c', 'Coming soon'),
      comment('d', 'Unreleased parts'),
    ]);

    expect([...ids]).toEqual(['a', 'b']);
  });

  it('marks parts’ and sections’ headings, and reports comments anywhere else', () => {
    const anchors = [anchor('a', 'part4'), anchor('b', 'section'), anchor('c', 'paragraph')];
    const result = markComingSoon(blocks, anchors, new Set(['a', 'b', 'c', 'd']));

    expect(result.blocks[0].coming_soon).toBe(true);
    expect(result.blocks[1].coming_soon).toBe(true);
    expect(blocks[0].coming_soon).toBeUndefined(); // a copy
    expect(result.count).toBe(2);
    expect(result.problems).toEqual([
      '"Unreleased:" c in block paragraph: not on a part\'s or a section\'s heading.',
      '"Unreleased:" d: no anchored text found in the page Markdown.',
    ]);
  });
});
