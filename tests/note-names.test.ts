import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { fixture } from '../src/fixture.ts';
import type { Block, RichText } from '../src/model.ts';
import { Reader } from '../src/Reader.tsx';

const renderBlocks = (blocks: Block[]) =>
  renderToStaticMarkup(createElement(Reader, { story: { ...fixture, blocks } }));
const paragraph = (...runs: RichText[]) =>
  renderBlocks([{ id: 'p', type: 'paragraph', paragraph: { rich_text: runs } }]);
const text = (plain_text: string, extra: Partial<RichText> = {}): RichText => ({ type: 'text', plain_text, ...extra });

/** The note names in some HTML, as letter and signs. */
function noteNames(html: string): string[] {
  return [
    ...html.matchAll(
      /<span class="note-name"><span class="note-name-letter">(?<letter>[A-G])<\/span>(?<signs>[^<]*)<\/span>/gu,
    ),
  ].map((match) => `${match.groups!.letter}${match.groups!.signs}`);
}

describe('note names in the story’s text', () => {
  it('are set apart, with their sharps and flats as symbols', () => {
    expect(noteNames(paragraph(text('The major third from C to E, and from F# to A#/Bb.')))).toEqual([
      'C',
      'E',
      'F♯',
      'A♯',
      'B♭',
    ]);
  });

  it('leave out "A" as a word', () => {
    expect(noteNames(paragraph(text('A tone has a pitch. Read A Geometry of Music.')))).toEqual([]);
  });

  it('look at the runs around them, so formatting doesn’t change what counts', () => {
    // "A" starts its run but not the sentence, so it's a note.
    expect(
      noteNames(paragraph(text('the mode starting on '), text('A', { annotations: { bold: true } }), text(' tone'))),
    ).toEqual(['A']);
    // Here it starts the sentence, so it's a word.
    expect(noteNames(paragraph(text('It ends. '), text('A', { annotations: { bold: true } }), text(' tone')))).toEqual(
      [],
    );
  });

  it('are found in links, but not in equations or code', () => {
    const html = paragraph(
      text('from C', { href: 'https://example.com' }),
      { type: 'equation', plain_text: 'C', equation: { expression: 'C' } },
      text('D', { annotations: { code: true } }),
    );
    expect(noteNames(html)).toEqual(['C']);
  });

  it('include a lone "A" in a table', () => {
    const html = renderBlocks([
      {
        id: 't',
        type: 'table',
        table: {},
        children: [{ id: 'r', type: 'table_row', table_row: { cells: [[text('A')], [text('A# Bb 204')]] } }],
      },
    ]);
    expect(noteNames(html)).toEqual(['A', 'A♯', 'B♭']);
  });
});
