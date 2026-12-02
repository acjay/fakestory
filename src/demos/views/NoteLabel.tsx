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
  const { letter, octave } = name.match(/^(?<letter>\p{Script=Greek})(?<octave>\d*)$/u)?.groups ?? {
    letter: name,
    octave: '',
  };

  return (
    <text {...text}>
      <tspan className="note-label-letter">{letter}</tspan>
      {octave && (
        // Lowered like a subscript, then the baseline restored for what follows.
        <tspan className="note-label-octave" dy="0.3em">
          {octave}
        </tspan>
      )}
    </text>
  );
}

/**
 * The tooltip for a note's mark: its letter's name, e.g. "alpha: 1st Greek
 * letter". It goes on the whole mark, as the mark's first child: the label
 * itself ignores the pointer, so clicks reach the mark, and so would never
 * show a tooltip of its own.
 */
export function NoteLetterTitle({ name }: { name: string }) {
  const title = greekLetterTitle(name.match(/^\p{Script=Greek}/u)?.[0] ?? '');
  return title ? <title>{title}</title> : null;
}
