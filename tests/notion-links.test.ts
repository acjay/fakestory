import { describe, expect, it } from 'vitest';

import type { Block } from '../src/model.ts';
import { notionPlaces, withNotionLinks } from '../scripts/notionLinks.ts';

const PAGE = '965fc5b8-e2dc-4c97-9ee5-82f68d17c408';
const PARAGRAPH = '1125fa8f-f6f5-80d2-827c-e8cbf848e83a';
const SUBPAGE = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const IN_SUBPAGE = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
const DISCUSSION = '4325fa8f-f6f5-809c-a27a-001c99ad4985';

const blocks = [
  { id: PARAGRAPH, type: 'paragraph' },
  { id: SUBPAGE, type: 'child_page', children: [{ id: IN_SUBPAGE, type: 'paragraph' }] },
] as Block[];

const places = notionPlaces(PAGE, blocks, [{ discussion_id: DISCUSSION, block_id: PARAGRAPH }]);

describe('Notion links in the import’s messages', () => {
  it('links a discussion to its comment, without a second link to its block', () => {
    const message =
      'Dynamic 4325fa8ff6f5809ca27a001c99ad4985 in block 1125fa8ff6f580d2827ce8cbf848e83a: not understood';

    expect(withNotionLinks(message, places)).toBe(
      `${message}\n  https://www.notion.so/965fc5b8e2dc4c979ee582f68d17c408` +
        '?d=4325fa8ff6f5809ca27a001c99ad4985#1125fa8ff6f580d2827ce8cbf848e83a',
    );
  });

  it('links a block on the page it’s on, including a subpage, and leaves unknown IDs alone', () => {
    const message = `Note: images without a caption: ${IN_SUBPAGE}, ${PARAGRAPH}, cccccccccccccccccccccccccccccccc`;

    expect(withNotionLinks(message, places).split('\n')).toEqual([
      message,
      `  https://www.notion.so/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa#${IN_SUBPAGE}`,
      '  https://www.notion.so/965fc5b8e2dc4c979ee582f68d17c408#1125fa8ff6f580d2827ce8cbf848e83a',
    ]);
  });

  it('leaves a message with no IDs as it is', () => {
    expect(withNotionLinks('Notion truncated the page Markdown.', places)).toBe('Notion truncated the page Markdown.');
  });
});
