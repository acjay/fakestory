/**
 * A note's name inside an SVG view, e.g. on a number line's or the octave
 * circle's marks, in KaTeX's own fonts so it matches the KaTeX elsewhere:
 * the letter in KaTeX's italic math font, the octave as a subscript. (KaTeX
 * itself renders HTML, which SVG text can't hold.)
 */

import type { SVGProps } from 'react';

import { greekLetterTitle } from '../../greekLetters';
import { withExamples } from '../../regex';

// KaTeX's fonts, for pages that show no other math.
import 'katex/dist/katex.min.css';

/**
 * A note's name, split into its letter, a superscript minus if it's counted
 * in fifths down from α (e.g. β⁻), and its octave, if it has one.
 */
const NOTE_NAME = withExamples(/^(?<letter>\p{Script=Greek})(?<down>⁻?)(?<octave>(?:-?\d+)?)$/u, {
  matches: {
    β2: { letter: 'β', down: '', octave: '2' },
    γ: { letter: 'γ', down: '', octave: '' },
    'δ-1': { letter: 'δ', down: '', octave: '-1' },
    'β⁻': { letter: 'β', down: '⁻', octave: '' },
    'γ⁻1': { letter: 'γ', down: '⁻', octave: '1' },
  },
  rejects: ['7', 'β-', 'β1x', 'β⁻⁻'],
});

export function NoteLabel({ name, ...text }: { name: string } & SVGProps<SVGTextElement>) {
  const groups = name.match(NOTE_NAME)?.groups;

  // Anything else, e.g. a scale degree's number, in the label's own font.
  if (!groups) {
    return <text {...text}>{name}</text>;
  }
  const { letter, down, octave } = groups;

  return (
    <text {...text}>
      <tspan className="note-label-letter">{letter}</tspan>
      {down && (
        // Raised like a superscript, as a true minus sign.
        <tspan className="note-label-octave" dy="-0.4em">
          −
        </tspan>
      )}
      {octave && (
        // Lowered like a subscript (from the superscript, if any), then the baseline restored for what follows.
        <tspan className="note-label-octave" dy={down ? '0.7em' : '0.3em'}>
          {/* Below octave 0, with a true minus sign. */}
          {octave.replace('-', '−')}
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
