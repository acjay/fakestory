import { describe, expect, it } from 'vitest';

import { parseAnnotation, selectAnnotations, type BlockComment } from '../scripts/annotations.ts';
import { renamedAnnotationProblems } from '../scripts/import-notion.ts';
import { interpretAnnotations, termId } from '../src/annotations.ts';
import type { Annotation, Block, RichText, StoredStory } from '../src/model.ts';

const text = (plain_text: string, extra: Partial<RichText> = {}): RichText => ({
  type: 'text',
  plain_text,
  ...extra,
});

/** Words carrying annotations, as the import leaves them. */
const anchored = (plain_text: string, ...ids: string[]): RichText => text(plain_text, { annotation_ids: ids });

const paragraph = (id: string, ...rich_text: RichText[]): Block => ({
  id,
  type: 'paragraph',
  paragraph: { rich_text },
});

const comment = (discussion_id: string, body: string, created_time = '2026-01-01T00:00:00Z'): BlockComment => ({
  discussion_id,
  created_time,
  rich_text: [text(body)],
  block_id: 'block',
});

/** An annotation as written in Notion, e.g. "Footnote: A note.", on a block. */
const annotation = (written: string, block = 'p'): Annotation => parseAnnotation([text(written)], block)!;

const interpret = (blocks: Block[], annotations: Record<string, Annotation>) =>
  interpretAnnotations({ title: 'Story', blocks, annotations });

const runsOf = (block: Block) => (block[block.type] as { rich_text: RichText[] }).rich_text;

describe('reading comments as annotations', () => {
  it('takes a name, attributes and body', () => {
    expect(parseAnnotation([text('Glossary (use: scale; also: mode, key; sic): A set of notes.')], 'b')).toEqual({
      name: 'glossary',
      attributes: { use: 'scale', also: 'mode, key', sic: true },
      body: [text('A set of notes.')],
      block: 'b',
    });
  });

  it('accepts names of a few words, in any case, and an empty body', () => {
    expect(parseAnnotation([text('Unreleased:')], 'b')).toEqual({ name: 'unreleased', body: [], block: 'b' });
    expect(parseAnnotation([text('Demo Link (Wide):https://x')], 'b')).toMatchObject({
      name: 'demo-link',
      attributes: { wide: true },
      body: [text('https://x')],
    });
  });

  it('keeps the body’s formatting, even with the name split across runs', () => {
    const runs = [text('Foot'), text('note: A '), text('bold', { annotations: { bold: true } }), text(' note.')];

    expect(parseAnnotation(runs, 'b')?.body).toEqual([
      text('A '),
      text('bold', { annotations: { bold: true } }),
      text(' note.'),
    ]);
  });

  it('leaves ordinary comments alone', () => {
    for (const written of ['Nice!', 'Coming soon', 'Is this right? Not sure: ask.', 'A long name of words: no']) {
      expect(parseAnnotation([text(written)], 'b')).toBeNull();
    }
  });

  it('reads each discussion by its first comment, never by replies', () => {
    const annotations = selectAnnotations([
      comment('d1', 'Footnote: A note.'),
      comment('d1', 'Idea: a reply, never published.', '2026-01-02T00:00:00Z'),
      comment('d2', 'Just a comment.'),
      comment('d3', 'Someday: a kind the site doesn’t know yet.'),
    ]);

    expect(Object.keys(annotations)).toEqual(['d1', 'd3']);
    expect(annotations.d1.body).toEqual([text('A note.')]);
  });

  it('stops the import on "Coming soon", which is now "Unreleased:"', () => {
    expect(renamedAnnotationProblems([comment('d1', 'Coming soon'), comment('d2', 'Coming soon: maybe')])).toEqual([
      'Comment d1 says "Coming soon": write "Unreleased:" instead.',
    ]);
  });
});

describe('interpreting annotations', () => {
  it('ignores kinds the site doesn’t know yet, keeping them in the story', () => {
    const blocks = [paragraph('p', anchored('Later', 'd1'))];
    const { story, problems } = interpret(blocks, { d1: annotation('Someday: later') });

    expect(problems).toEqual([]);
    expect(runsOf(story.blocks[0])).toEqual([anchored('Later', 'd1')]);
  });

  it('reads older snapshots, which have their footnotes and glossary already', () => {
    const stored: StoredStory = { title: 'Story', blocks: [], footnotes: { f: [text('A note.')] }, glossary: {} };

    expect(interpretAnnotations(stored).story).toEqual({ ...stored, glossary: {} });
  });

  describe('footnotes', () => {
    it('mark their words, and keep their text', () => {
      const blocks = [paragraph('p', text('As they say, '), anchored('the map', 'f1'))];
      const { story, problems } = interpret(blocks, { f1: annotation('Footnote: A note.') });

      expect(problems).toEqual([]);
      expect(runsOf(story.blocks[0])[1].footnote).toBe('f1');
      expect(story.footnotes).toEqual({ f1: [text('A note.')] });
      expect(runsOf(blocks[0])[1].footnote).toBeUndefined(); // a copy
    });

    it('report overlaps, and notes on no words, by ID only', () => {
      const blocks = [paragraph('p', anchored('Secret words', 'f1', 'f2'))];
      const { story, problems } = interpret(blocks, {
        f1: annotation('Footnote: One.'),
        f2: annotation('Footnote: Two.'),
        f3: annotation('Footnote: Three.'),
      });

      expect(Object.keys(story.footnotes)).toEqual(['f1']);
      expect(problems).toEqual([
        'Footnote f2 in block p: overlaps footnote f1; kept the earlier one.',
        'Footnote f3 in block p: no anchored text found in the page Markdown.',
      ]);
      expect(problems.join()).not.toContain('Secret');
    });
  });

  describe('dynamic numbers', () => {
    it('mark their number with its expression', () => {
      const blocks = [paragraph('p', text('α2 is at '), anchored('400Hz', 'd1'))];
      const { story, problems } = interpret(blocks, { d1: annotation('Dynamic: base tone + octave') });

      expect(problems).toEqual([]);
      expect(runsOf(story.blocks[0])[1].dynamic).toBe('base tone + octave');
    });

    it('report numbers that don’t add up', () => {
      const blocks = [paragraph('p', anchored('300Hz', 'd1'))];

      expect(interpret(blocks, { d1: annotation('Dynamic: base tone + octave') }).problems).toEqual([
        'Dynamic d1 in block p: the text says 300, but "base tone + octave" is 400 at the default base tone.',
      ]);
    });
  });

  describe('units marks', () => {
    it('mark their words with how pitch units treat them', () => {
      const blocks = [paragraph('p', text('an octave is '), anchored('1200 cents', 'u1'), text(' wide'))];
      const { story, problems } = interpret(blocks, { u1: annotation('Units: as written') });

      expect(problems).toEqual([]);
      expect(runsOf(story.blocks[0])[1].units).toBe('as written');
      expect(runsOf(story.blocks[0])[0].units).toBeUndefined();
    });

    it('take any of the three, in any case', () => {
      const blocks = [paragraph('p', anchored('in cents', 'u1'), anchored('in octaves', 'u2'))];
      const { story } = interpret(blocks, {
        u1: annotation('Units: Cents only'),
        u2: annotation('Units: octaves only'),
      });

      expect(runsOf(story.blocks[0]).map((run) => run.units)).toEqual(['cents only', 'octaves only']);
    });

    it('report anything else', () => {
      const blocks = [paragraph('p', anchored('702 cents', 'u1'))];

      expect(interpret(blocks, { u1: annotation('Units: hertz') }).problems).toEqual([
        'Units u1 in block p: "hertz" isn\'t one of "as written", "cents only", "octaves only".',
      ]);
    });
  });

  describe('the glossary', () => {
    const glossaryOf = (entries: [string, string][]) => {
      const blocks = [paragraph('p', ...entries.map(([words], index) => anchored(words, `g${index}`)))];
      const annotations = Object.fromEntries(entries.map(([, written], index) => [`g${index}`, annotation(written)]));
      return interpret(blocks, annotations);
    };

    it('names each entry after its words, in the singular, with other names after "also:"', () => {
      const { story, problems } = glossaryOf([[' perfect fifths ', 'Glossary (also: fifth,  P5 ): A 3:2 ratio.']]);

      expect(problems).toEqual([]);
      expect(story.glossary).toEqual({
        'perfect-fifth': {
          name: 'perfect fifth',
          synonyms: ['fifth', 'P5'],
          definition: [text('A 3:2 ratio.')],
          introducedIn: 'p',
        },
      });
    });

    it('names an entry by "use:", keeping its words as another name unless they are its plural', () => {
      const { story } = glossaryOf([
        ['scales', 'Glossary (use: scale): A set of notes.'],
        ['fifths', 'Glossary (Use: perfect fifth; also: P5): A 3:2 ratio.'],
      ]);

      expect(story.glossary).toEqual({
        scale: { name: 'scale', definition: [text('A set of notes.')], introducedIn: 'p' },
        'perfect-fifth': {
          name: 'perfect fifth',
          synonyms: ['fifths', 'P5'],
          definition: [text('A 3:2 ratio.')],
          introducedIn: 'p',
        },
      });
    });

    it('takes the words as they are with "sic"', () => {
      const { story } = glossaryOf([['Pythagoreans', 'Glossary (sic): A school.']]);

      expect(story.glossary).toEqual({
        pythagoreans: { name: 'Pythagoreans', verbatim: true, definition: [text('A school.')], introducedIn: 'p' },
      });
    });

    it('reports names used twice, other names included', () => {
      const { story, problems } = glossaryOf([
        ['Fifth', 'Glossary (also: P5): One.'],
        ['fifth', 'Glossary: Two.'],
        ['perfect fifth', 'Glossary (also: p5): Three.'],
      ]);

      expect(Object.keys(story.glossary)).toEqual(['fifth']);
      expect(problems).toEqual([
        'Glossary g1 in block p: a name is already used by another term.',
        'Glossary g2 in block p: a name is already used by another term.',
      ]);
    });

    it('makes IDs from the words', () => {
      expect(termId('Pythagorean tuning')).toBe('pythagorean-tuning');
      expect(termId('Ré-mi, “fa”')).toBe('re-mi-fa');
    });
  });

  describe('unreleased parts and sections', () => {
    const blocks: Block[] = [
      { id: 'part-4', type: 'heading_1', heading_1: { rich_text: [anchored('Part 4', 'u1')] } },
      { id: 'section', type: 'heading_2', heading_2: { rich_text: [text('A section')] } },
      paragraph('paragraph', anchored('Words', 'u3')),
    ];

    it('mark parts’ and sections’ headings, on their words or the whole heading, and report anywhere else', () => {
      const { story, problems } = interpret(blocks, {
        u1: annotation('Unreleased:', 'part4'),
        u2: annotation('Unreleased:', 'section'),
        u3: annotation('Unreleased:', 'paragraph'),
      });

      expect(story.blocks.map((block) => block.unreleased)).toEqual([true, true, undefined]);
      expect(problems).toEqual(["Unreleased u3 in block paragraph: not on a part's or a section's heading."]);
    });
  });

  describe('parts read as one page', () => {
    it('mark a part’s heading, and report anywhere else', () => {
      const blocks: Block[] = [
        { id: 'review', type: 'heading_1', heading_1: { rich_text: [anchored('Review', 'f1')] } },
        { id: 'question', type: 'heading_2', heading_2: { rich_text: [anchored('A question', 'f2')] } },
      ];
      const { story, problems } = interpret(blocks, {
        f1: annotation('Flatten:', 'review'),
        f2: annotation('Flatten:', 'question'),
      });

      expect(story.blocks.map((block) => block.flatten)).toEqual([true, undefined]);
      expect(problems).toEqual(["Flatten f2 in block question: not on a part's heading."]);
    });
  });
});
