/**
 * How the story's plain text is rewritten as it's shown: what's found in it,
 * and what each find becomes.
 *
 * Each kind of rewrite has a finder, which looks at a whole block's text and
 * returns spans: where something is, and what it is. They all run once per
 * block (`findRewrites`), so each sees the sentence around it, whatever the
 * formatting. Where finds overlap, the kind earlier in `KINDS` wins. Each run
 * then shows its text with its spans as their components (`RewrittenText`),
 * and the plain text between them with sharps, flats and Greek letters'
 * names (see `plainText`).
 *
 * Whole runs are decided before this, in RichTextView.tsx: equations,
 * numbers that follow the base tone, and code.
 */

import { Fragment, type ReactNode } from 'react';

import { GlossaryTerm, type TermPart } from './glossary';
import { withGreekLetterTitles } from './greekLetters';
import type { RichText } from './model';
import { withAccidentals } from './music/accidentals';
import { findLetterNotes } from './music/letterNotes';
import { noteToLatex, splitNotes } from './music/noteMath';
import { splitPitchDistances } from './music/pitchDistances';
import { NoteMention } from './NoteMention';
import { NoteName } from './NoteName';
import { PitchDistance } from './PitchDistance';

/** What a span of text is, and what it shows as. */
export type Rewrite =
  /** "702 cents", in the reader's units (PitchDistance.tsx). */
  | { kind: 'pitchDistance'; inCents: string; inOctaves: string }
  /** A glossary term, which opens its definition. */
  | { kind: 'glossaryTerm'; termId: string }
  /** A standard note name, "C" or "F#", set apart (music/letterNotes.ts). */
  | { kind: 'letterNote'; letter: string; accidental: string }
  /** A Greek note, "α1", shown as KaTeX and playable. */
  | { kind: 'greekNote'; note: string };

export type Kind = Rewrite['kind'];

/** A rewrite and the text it covers, from `start` up to `end`. */
export type Span = Rewrite & { start: number; end: number };

/** Where in a block a run is, which decides what may be found in it. */
export type RunPlace = {
  /** It's a link: nothing interactive may go inside. */
  inLink: boolean;

  /** It's among the words a footnote hangs from, which open the footnote, not terms. */
  inFootnote: boolean;

  /** Its pitch units were marked by the author ("Units:"), so its distances stay as written. */
  hasUnits: boolean;
};

/**
 * The kinds, in order: where two finds overlap, the earlier kind wins. Each
 * says where it may go; a find it may not make there is dropped before
 * overlaps are settled, so it doesn't hide another kind's.
 */
export const KINDS: { kind: Kind; allowed: (place: RunPlace) => boolean }[] = [
  { kind: 'pitchDistance', allowed: (place) => !place.hasUnits },
  // Terms and Greek notes are buttons, which can't go in a link.
  { kind: 'glossaryTerm', allowed: (place) => !place.inLink && !place.inFootnote },
  { kind: 'letterNote', allowed: () => true },
  { kind: 'greekNote', allowed: (place) => !place.inLink },
];

/** What the finders need beyond the text. */
export type FindOptions = {
  /** The glossary's term finder, as here (none where terms are off, as in headings). */
  findTerms: (text: string) => TermPart[];

  /** Whether the block is a table cell, where every lone letter A to G is a note. */
  inTable: boolean;
};

/** Each kind's finder: the spans of that kind in a block's text. */
const FINDERS: Record<Kind, (text: string, options: FindOptions) => Span[]> = {
  pitchDistance: (text) =>
    spansOf(splitPitchDistances(text), (part) =>
      typeof part === 'string' ? null : { kind: 'pitchDistance', inCents: part.inCents, inOctaves: part.inOctaves },
    ),
  glossaryTerm: (text, { findTerms }) =>
    spansOf(findTerms(text), (part) =>
      typeof part === 'string' ? null : { kind: 'glossaryTerm', termId: part.termId },
    ),
  letterNote: (text, { inTable }) =>
    findLetterNotes(text, { inTable }).map(({ index, length, letter, accidental }) => ({
      kind: 'letterNote',
      letter,
      accidental,
      start: index,
      end: index + length,
    })),
  greekNote: (text) =>
    spansOf(splitNotes(text), (part) => (typeof part === 'string' ? null : { kind: 'greekNote', note: part.note })),
};

/**
 * Spans from a splitter's parts: plain strings, and finds with their text.
 * `toRewrite` gives a find's rewrite, or null for plain text.
 */
function spansOf<Part extends string | { text?: string; note?: string }>(
  parts: Part[],
  toRewrite: (part: Part) => Rewrite | null,
): Span[] {
  const spans: Span[] = [];
  let offset = 0;

  for (const part of parts) {
    const length = typeof part === 'string' ? part.length : (part.text ?? part.note ?? '').length;
    const rewrite = toRewrite(part);
    if (rewrite) {
      spans.push({ ...rewrite, start: offset, end: offset + length });
    }
    offset += length;
  }

  return spans;
}

/** A run of the block, as the finders see it. */
export type RunText = {
  /** Its text, or filler of the same length for text that's never rewritten (equations, code). */
  text: string;
  place: RunPlace;
};

/** A run's text for the finders: filler for runs whose text is never rewritten, so nothing is found there. */
export function runText(run: RichText, place: RunPlace): RunText {
  const isProse = run.type !== 'equation' && !run.dynamic && !run.annotations?.code;
  return { text: isProse ? run.plain_text : '█'.repeat(run.plain_text.length || 1), place };
}

/**
 * The spans in each of a block's runs, at places in that run's text. A find
 * that crosses from one run into another is dropped.
 */
export function findRewrites(runs: RunText[], options: FindOptions): Span[][] {
  const starts: number[] = [];
  let text = '';
  for (const run of runs) {
    starts.push(text.length);
    text += run.text;
  }
  const runAt = (start: number, end: number) => {
    let index = starts.length - 1;
    while (index > 0 && starts[index]! > start) {
      index -= 1;
    }
    const runEnd = starts[index + 1] ?? text.length;
    return end <= runEnd ? index : -1;
  };

  // Every kind's finds that are allowed where they are, kinds in order.
  const candidates = KINDS.flatMap(({ kind, allowed }) =>
    FINDERS[kind](text, options).flatMap((span) => {
      const index = runAt(span.start, span.end);
      return index >= 0 && allowed(runs[index]!.place) ? [{ span, index }] : [];
    }),
  );

  // Earlier kinds first: each find stays unless it overlaps one already kept.
  const kept: { span: Span; index: number }[] = [];
  for (const candidate of candidates) {
    const overlaps = kept.some(({ span }) => candidate.span.start < span.end && span.start < candidate.span.end);
    if (!overlaps) {
      kept.push(candidate);
    }
  }

  // Each run's spans, in order, at places in its own text.
  return runs.map((_, index) =>
    kept
      .filter((candidate) => candidate.index === index)
      .map(({ span }) => ({ ...span, start: span.start - starts[index]!, end: span.end - starts[index]! }))
      .sort((a, b) => a.start - b.start),
  );
}

/** A run's text, with its spans as their components and the rest as plain text. */
export function RewrittenText({ text, spans }: { text: string; spans: Span[] }): ReactNode {
  if (spans.length === 0) {
    return plainText(text);
  }

  const parts: ReactNode[] = [];
  let last = 0;
  for (const span of spans) {
    if (span.start > last) {
      parts.push(<Fragment key={`text-${last}`}>{plainText(text.slice(last, span.start))}</Fragment>);
    }
    parts.push(<Fragment key={`span-${span.start}`}>{spanContent(span, text.slice(span.start, span.end))}</Fragment>);
    last = span.end;
  }
  if (last < text.length) {
    parts.push(<Fragment key={`text-${last}`}>{plainText(text.slice(last))}</Fragment>);
  }
  return parts;
}

/** What a span shows as. */
function spanContent(span: Span, text: string): ReactNode {
  switch (span.kind) {
    case 'pitchDistance':
      return <PitchDistance inCents={span.inCents} inOctaves={span.inOctaves} />;
    case 'glossaryTerm':
      return <GlossaryTerm termId={span.termId}>{plainText(text)}</GlossaryTerm>;
    case 'letterNote':
      return <NoteName letter={span.letter} accidental={span.accidental} />;
    case 'greekNote':
      return <NoteMention name={span.note} expression={noteToLatex(span.note)} />;
  }
}

/** Plain text, with sharps and flats as symbols and Greek letters' names as tooltips. */
export function plainText(text: string): ReactNode {
  return withGreekLetterTitles(withAccidentals(text));
}
