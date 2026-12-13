/**
 * Demo text with its note names in KaTeX, like the story: "Add 702 cents to
 * γ to get δ" shows γ and δ as math. In demos a lone Greek letter always names
 * a note, so pitch classes ("α") count as well as notes ("α1").
 *
 * Distances in cents read in the reader's units, as in the story: "Add 0.585
 * octaves to γ" unless they chose cents (see pitchUnits.ts).
 */

import { Fragment } from 'react';

import { withGreekLetterTitles } from '../greekLetters';
import { MathExpression } from '../MathExpression';
import { noteToLatex, splitNotes } from '../music/noteMath';
import { textInUnits } from '../music/pitchDistances';
import { usePitchUnits } from '../pitchUnits';

export function MathText({ text }: { text: string }) {
  const units = usePitchUnits();

  return (
    <>
      {splitNotes(text, { bareLetters: true }).map((part, index) =>
        typeof part === 'string' ? (
          <Fragment key={index}>{withGreekLetterTitles(textInUnits(part, units))}</Fragment>
        ) : (
          <MathExpression key={index} expression={noteToLatex(part.note)} />
        ),
      )}
    </>
  );
}
