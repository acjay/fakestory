import { describe, expect, it } from 'vitest';

import { markComingSoon, selectComingSoon } from '../scripts/comingSoon.ts';
import type { MarkdownAnchor, NotionComment } from '../scripts/footnotes.ts';
import { hidesUnreleased } from '../scripts/unreleased.ts';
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
];

describe('the "Coming soon" import', () => {
  it('reads discussions that start with "Coming soon", in any case', () => {
    const ids = selectComingSoon([
      comment('a', 'Coming soon'),
      comment('b', 'coming soon!'),
      comment('c', 'Soon, coming'),
    ]);

    expect([...ids]).toEqual(['a', 'b']);
  });

  it('marks parts’ headings, and reports comments anywhere else', () => {
    const result = markComingSoon(blocks, [anchor('a', 'part4'), anchor('b', 'section')], new Set(['a', 'b', 'c']));

    expect(result.blocks[0].coming_soon).toBe(true);
    expect(blocks[0].coming_soon).toBeUndefined(); // a copy
    expect(result.count).toBe(1);
    expect(result.problems).toEqual([
      '"Coming soon" b in block section: not on a part\'s heading.',
      '"Coming soon" c: no anchored text found in the page Markdown.',
    ]);
  });
});

describe('which builds leave unreleased parts out', () => {
  const withEnv = (env: Record<string, string | undefined>, run: () => void) => {
    const saved = { ...process.env };
    Object.assign(process.env, env);
    for (const [key, value] of Object.entries(env)) if (value === undefined) delete process.env[key];
    try {
      run();
    } finally {
      process.env = saved;
    }
  };

  it('production and unknown builds do; previews and development don’t', () => {
    withEnv({ WORKERS_CI_BRANCH: 'main', SHOW_UNRELEASED: undefined }, () =>
      expect(hidesUnreleased('build')).toBe(true),
    );
    withEnv({ WORKERS_CI_BRANCH: undefined, SHOW_UNRELEASED: undefined }, () =>
      expect(hidesUnreleased('build')).toBe(true),
    );
    withEnv({ WORKERS_CI_BRANCH: 'coming-soon', SHOW_UNRELEASED: undefined }, () =>
      expect(hidesUnreleased('build')).toBe(false),
    );
    withEnv({ WORKERS_CI_BRANCH: 'main', SHOW_UNRELEASED: '1' }, () => expect(hidesUnreleased('build')).toBe(false));
    withEnv({ WORKERS_CI_BRANCH: 'main' }, () => expect(hidesUnreleased('serve')).toBe(false));
  });
});
