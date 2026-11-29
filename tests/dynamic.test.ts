import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';

import { anchorDynamics, selectDynamics } from '../scripts/dynamic.ts';
import type { MarkdownAnchor, NotionComment } from '../scripts/footnotes.ts';
import { fixture } from '../src/fixture.ts';
import type { Block, RichText } from '../src/model.ts';
import { dynamicProblem, expressionRatio, withFrequency } from '../src/music/dynamicNumbers.ts';
import { Reader } from '../src/Reader.tsx';

const text = (plain_text: string): RichText => ({ type: 'text', plain_text });
const paragraph = (id: string, ...runs: RichText[]): Block => ({
  id,
  type: 'paragraph',
  paragraph: { rich_text: runs },
});
const anchor = (blockId: string, discussionId: string, spanText: string): MarkdownAnchor => ({
  blockId,
  discussionIds: [discussionId],
  text: spanText,
  occurrence: 0,
});
const comment = (discussion_id: string, body: string, created_time = '2026-11-28T15:24:00Z'): NotionComment => ({
  discussion_id,
  created_time,
  rich_text: [text(body)],
});

describe('dynamic number expressions', () => {
  it('stack intervals up and down from the base tone', () => {
    expect(expressionRatio('base tone')).toBe(1);
    expect(expressionRatio('base tone + octave')).toBe(2);
    expect(expressionRatio('base tone - octave')).toBe(0.5);
    expect(expressionRatio('base tone + perfect fifth')).toBe(1.5);
    expect(expressionRatio('base tone + octave + perfect fifth')).toBe(3);
    expect(expressionRatio('Base tone + 2 octaves')).toBe(4);
    expect(expressionRatio('base tone − perfect fourth')).toBe(0.75);
  });

  it('reject anything else', () => {
    expect(expressionRatio('base tone + major third')).toBeNull();
    expect(expressionRatio('octave')).toBeNull();
    expect(expressionRatio('')).toBeNull();
  });

  it('rewrite the number in the text’s own style', () => {
    expect(withFrequency('200Hz', 1, 275)).toBe('275Hz');
    expect(withFrequency('600 Hz', 3, 275)).toBe('825 Hz');
    expect(withFrequency('300Hz', 1.5, 133)).toBe('199.5Hz');
    expect(withFrequency('no number', 2, 275)).toBe('no number');
  });

  it('check the text against the expression at the default 200 Hz', () => {
    expect(dynamicProblem('400Hz', 'base tone + octave')).toBeNull();
    expect(dynamicProblem('300Hz', 'base tone + octave')).toBe(
      'the text says 300, but "base tone + octave" is 400 at the default base tone.',
    );
    expect(dynamicProblem('Hz', 'base tone')).toBe('the marked text has no number.');
    expect(dynamicProblem('200Hz', 'base tone + tritone')).toMatch(/isn't an expression we understand/);
  });
});

describe('importing dynamic numbers', () => {
  it('select the first comment of discussions starting with "Dynamic: "', () => {
    const comments = [
      comment('d1', 'Dynamic: base tone + octave'),
      comment('d1', 'A reply', '2026-11-29T00:00:00Z'),
      comment('d2', 'Footnote: not a number'),
      comment('d3', 'Just a comment'),
    ];

    expect(selectDynamics(comments)).toEqual({ d1: 'base tone + octave' });
  });

  it('mark the anchored text with its expression', () => {
    const blocks = [paragraph('p', text('α2 is at 400Hz, so…'))];
    const result = anchorDynamics(blocks, [anchor('p', 'd1', '400Hz')], { d1: 'base tone + octave' });
    const runs = (result.blocks[0].paragraph as { rich_text: RichText[] }).rich_text;

    expect(runs.map((run) => [run.plain_text, run.dynamic])).toEqual([
      ['α2 is at ', undefined],
      ['400Hz', 'base tone + octave'],
      [', so…', undefined],
    ]);
    expect(result).toMatchObject({ count: 1, problems: [] });
  });

  it('report numbers that don’t add up, or that are anchored nowhere', () => {
    const blocks = [paragraph('p', text('β1 is at 300Hz.'))];
    const result = anchorDynamics(blocks, [anchor('p', 'd1', '300Hz')], {
      d1: 'base tone + octave',
      d2: 'base tone',
    });

    expect(result.count).toBe(0);
    expect(result.problems).toEqual([
      'Dynamic number d1 in block p: the text says 300, but "base tone + octave" is 400 at the default base tone.',
      'Dynamic number d2: no anchored text found in the page Markdown.',
    ]);
  });
});

describe('reading dynamic numbers', () => {
  it('show the number for the reader’s base tone, as a button opening a note', () => {
    const story = {
      ...fixture,
      blocks: [paragraph('p', text('α2 is at '), { ...text('400Hz'), dynamic: 'base tone + octave' })],
    };
    const html = renderToStaticMarkup(createElement(Reader, { story }));

    // Tests have no saved tone, so the default 200 Hz base. No ♪: the number is the button.
    expect(html).toContain(
      'α2 is at <span class="footnote"><button type="button" class="footnote-text" aria-expanded="false">400Hz<span class="visually-hidden"> (about this number)</span></button>',
    );
    expect(html).not.toContain('footnote-marker');
  });
});
