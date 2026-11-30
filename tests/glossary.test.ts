import { describe, expect, it } from 'vitest';

import type { MarkdownAnchor, NotionComment } from '../scripts/footnotes.ts';
import { buildGlossary, selectGlossary, termId } from '../scripts/glossary.ts';
import type { RichText } from '../src/model.ts';

const text = (content: string): RichText => ({ type: 'text', plain_text: content });

const comment = (discussion: string, content: string, created = '2026-01-01T00:00:00Z'): NotionComment => ({
  discussion_id: discussion,
  created_time: created,
  rich_text: [text(content)],
});

const anchor = (discussion: string, words: string): MarkdownAnchor => ({
  blockId: 'block',
  discussionIds: [discussion],
  text: words,
  occurrence: 0,
});

describe('glossary import', () => {
  it('takes definitions from discussions that start with "Glossary: "', () => {
    const definitions = selectGlossary([
      comment('d1', 'Glossary: A 3:2 ratio.'),
      comment('d1', 'A reply, never published.', '2026-01-02T00:00:00Z'),
      comment('d2', 'Footnote: not a definition.'),
    ]);

    expect(definitions).toEqual({ d1: { definition: [text('A 3:2 ratio.')], synonyms: [] } });
  });

  it('reads other names for the term from parentheses', () => {
    const definitions = selectGlossary([comment('d1', 'Glossary (also: fifth,  P5 ): A 3:2 ratio.')]);

    expect(definitions).toEqual({ d1: { definition: [text('A 3:2 ratio.')], synonyms: ['fifth', 'P5'] } });
  });

  it('reads the name to use, and other names, separated by a semicolon', () => {
    const definitions = selectGlossary([
      comment('d1', 'Glossary (use: scale): A set of notes.'),
      comment('d2', 'Glossary (Use: perfect fifth; also: fifth, P5): A 3:2 ratio.'),
    ]);

    expect(definitions).toEqual({
      d1: { definition: [text('A set of notes.')], name: 'scale', synonyms: [] },
      d2: { definition: [text('A 3:2 ratio.')], name: 'perfect fifth', synonyms: ['fifth', 'P5'] },
    });
  });

  it('names an entry by "use:", keeping the anchored words as another name unless they are its plural', () => {
    const { glossary } = buildGlossary([anchor('d1', 'scales'), anchor('d2', 'fifths')], {
      d1: { definition: [text('A set of notes.')], name: 'scale', synonyms: [] },
      d2: { definition: [text('A 3:2 ratio.')], name: 'perfect fifth', synonyms: ['P5'] },
    });

    expect(glossary).toEqual({
      scale: { name: 'scale', definition: [text('A set of notes.')] },
      'perfect-fifth': { name: 'perfect fifth', synonyms: ['fifths', 'P5'], definition: [text('A 3:2 ratio.')] },
    });
  });

  it('names an entry in the singular, unless "(sic)"', () => {
    const definitions = selectGlossary([
      comment('d1', 'Glossary: Rates of vibration.'),
      comment('d2', 'Glossary (sic; also: Pythagoras): A philosopher.'),
    ]);
    expect(definitions.d2).toEqual({ definition: [text('A philosopher.')], synonyms: ['Pythagoras'], verbatim: true });

    const { glossary } = buildGlossary([anchor('d1', 'frequencies'), anchor('d2', 'Pythagoreans')], {
      ...definitions,
      d2: { ...definitions.d2, synonyms: [] },
    });
    expect(glossary).toEqual({
      frequency: { name: 'frequency', definition: [text('Rates of vibration.')] },
      pythagoreans: { name: 'Pythagoreans', verbatim: true, definition: [text('A philosopher.')] },
    });
  });

  it('names each entry after its anchored words', () => {
    const { glossary, problems } = buildGlossary([anchor('d1', ' perfect fifth ')], {
      d1: { definition: [text('A 3:2 ratio.')], synonyms: ['fifth'] },
    });

    expect(glossary).toEqual({
      'perfect-fifth': { name: 'perfect fifth', synonyms: ['fifth'], definition: [text('A 3:2 ratio.')] },
    });
    expect(problems).toEqual([]);
  });

  it('reports names used twice, other names included, and definitions with no anchor', () => {
    const entry = (content: string, synonyms: string[] = []) => ({ definition: [text(content)], synonyms });
    const definitions = {
      d1: entry('One.', ['P5']),
      d2: entry('Two.'),
      d3: entry('Three.', ['p5']),
      d4: entry('Four.'),
    };
    const anchors = [anchor('d1', 'Fifth'), anchor('d2', 'fifth'), anchor('d3', 'perfect fifth')];
    const { glossary, problems } = buildGlossary(anchors, definitions);

    expect(Object.keys(glossary)).toEqual(['fifth']);
    expect(problems).toEqual([
      'Glossary entry d2 in block block: a name is already used by another term.',
      'Glossary entry d3 in block block: a name is already used by another term.',
      'Glossary entry d4: no anchored text found in the page Markdown.',
    ]);
  });

  it('makes IDs from the words', () => {
    expect(termId('Pythagorean tuning')).toBe('pythagorean-tuning');
    expect(termId('Ré-mi, “fa”')).toBe('re-mi-fa');
  });
});
