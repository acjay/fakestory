import { describe, expect, it } from 'vitest';

import type { TermPart } from './glossary';
import { findRewrites, KINDS, type RunPlace, type RunText } from './textRewrites';

const prose: RunPlace = { inLink: false, inFootnote: false, hasUnits: false };
const run = (text: string, place: Partial<RunPlace> = {}): RunText => ({ text, place: { ...prose, ...place } });

/** A glossary with one term, "cents", standing in for the real one. */
const findTerms = (text: string): TermPart[] => {
  const parts: TermPart[] = [];
  let last = 0;
  for (const match of text.matchAll(/\bcents\b|\bfifth\b/g)) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push({ termId: match[0], text: match[0] });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
};

/** Each run's finds, as kind and text. */
function finds(runs: RunText[], inTable = false): string[][] {
  return findRewrites(runs, { findTerms, inTable }).map((spans, index) =>
    spans.map((span) => `${span.kind}:${runs[index]!.text.slice(span.start, span.end)}`),
  );
}

describe('findRewrites', () => {
  it('finds each kind, in order through the text', () => {
    expect(finds([run('From C to G is a fifth, 702 cents, like α1 to β1.')])).toEqual([
      ['letterNote:C', 'letterNote:G', 'glossaryTerm:fifth', 'pitchDistance:702 cents', 'greekNote:α1', 'greekNote:β1'],
    ]);
  });

  it('lets the earlier kind win an overlap', () => {
    // "cents" is a term, but here it's part of a pitch distance.
    expect(finds([run('702 cents')])).toEqual([['pitchDistance:702 cents']]);
    expect(KINDS.map(({ kind }) => kind)).toEqual(['pitchDistance', 'glossaryTerm', 'letterNote', 'greekNote']);
  });

  it('leaves a run marked with its units alone, so a term in it shows instead', () => {
    expect(finds([run('702 cents', { hasUnits: true })])).toEqual([['glossaryTerm:cents']]);
  });

  it('puts no buttons in links, but sets apart note names there', () => {
    expect(finds([run('a fifth from C, α1', { inLink: true })])).toEqual([['letterNote:C']]);
  });

  it('opens no terms in the words a footnote hangs from', () => {
    expect(finds([run('a fifth', { inFootnote: true })])).toEqual([[]]);
  });

  it('sees across runs, so formatting doesn’t change what counts', () => {
    // "A" starts its run, not its sentence: a note.
    expect(finds([run('the mode on '), run('A'), run(' tone')])).toEqual([[], ['letterNote:A'], []]);
  });

  it('drops a find that crosses from one run into another', () => {
    expect(finds([run('702'), run(' cents')])).toEqual([[], ['glossaryTerm:cents']]);
  });

  it('finds nothing in filler, as for equations and code', () => {
    expect(finds([run('from '), run('███'), run(' to C')])).toEqual([[], [], ['letterNote:C']]);
  });
});
