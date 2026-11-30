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

    expect(definitions).toEqual({ d1: [text('A 3:2 ratio.')] });
  });

  it('names each entry after its anchored words', () => {
    const { glossary, problems } = buildGlossary([anchor('d1', ' perfect fifth ')], { d1: [text('A 3:2 ratio.')] });

    expect(glossary).toEqual({ 'perfect-fifth': { name: 'perfect fifth', definition: [text('A 3:2 ratio.')] } });
    expect(problems).toEqual([]);
  });

  it('reports terms defined twice, and definitions with no anchor', () => {
    const definitions = { d1: [text('One.')], d2: [text('Two.')], d3: [text('Three.')] };
    const { glossary, problems } = buildGlossary([anchor('d1', 'Fifth'), anchor('d2', 'fifth')], definitions);

    expect(Object.keys(glossary)).toEqual(['fifth']);
    expect(problems).toEqual([
      'Glossary entry d2 in block block: the term is already defined.',
      'Glossary entry d3: no anchored text found in the page Markdown.',
    ]);
  });

  it('makes IDs from the words', () => {
    expect(termId('Pythagorean tuning')).toBe('pythagorean-tuning');
    expect(termId('Ré-mi, “fa”')).toBe('re-mi-fa');
  });
});
