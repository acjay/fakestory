/**
 * Demo text with its note names in KaTeX, like the story: "Add 702 cents to
 * γ to get δ" shows γ and δ as math. In demos a lone Greek letter always names
 * a note, so pitch classes ("α") count as well as notes ("α1").
 */

import { Fragment } from 'react';

import { withGreekLetterTitles } from '../greekLetters';
import { MathExpression } from '../MathExpression';
import { noteToLatex, splitNotes } from '../music/noteMath';

export function MathText({ text }: { text: string }) {
  return (
    <>
      {splitNotes(text, { bareLetters: true }).map((part, index) =>
        typeof part === 'string' ? (
          <Fragment key={index}>{withGreekLetterTitles(part)}</Fragment>
        ) : (
          <MathExpression key={index} expression={noteToLatex(part.note)} />
        ),
      )}
    </>
  );
}
