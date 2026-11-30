/**
 * A note's name inside an SVG view, e.g. on a number line's or the octave
 * circle's marks, in KaTeX's own fonts so it matches the KaTeX elsewhere:
 * the letter in KaTeX's italic math font, the octave as a subscript. (KaTeX
 * itself renders HTML, which SVG text can't hold.)
 */

import type { SVGProps } from 'react';

import { greekLetterTitle } from '../../greekLetters';

// KaTeX's fonts, for pages that show no other math.
import 'katex/dist/katex.min.css';

export function NoteLabel({ name, ...text }: { name: string } & SVGProps<SVGTextElement>) {
  const [, letter, octave] = name.match(/^(\p{Script=Greek})(\d*)$/u) ?? [null, name, ''];

  return (
    <text {...text}>
      {/* The letter's name as a tooltip, e.g. "alpha: 1st Greek letter". */}
      <tspan className="note-label-letter">
        {greekLetterTitle(letter) && <title>{greekLetterTitle(letter)}</title>}
        {letter}
      </tspan>
      {octave && (
        // Lowered like a subscript, then the baseline restored for what follows.
        <tspan className="note-label-octave" dy="0.3em">
          {octave}
        </tspan>
      )}
    </text>
  );
}
