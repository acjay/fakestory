/**
 * A two-way dial for picking two notes at once: a 3×3 window onto the table
 * of intervals between the seven natural notes. Note 1 runs down the left
 * axis and note 2 across the top, each showing the current letter with its
 * neighbors (wrapping from G round to A). Each cell names the interval from
 * its row's note up to its column's, and the middle one, ringed, is the pair
 * chosen now. Clicking a cell or an axis letter moves there, as do the arrow
 * keys.
 */

import { type CSSProperties, type KeyboardEvent } from 'react';

import { intervalBetween, LETTERS } from '../intervalNames/model';

/** The letter `by` places from this one, wrapping round. */
const shifted = (letter: string, by: number) => LETTERS[(LETTERS.indexOf(letter) + by + 7) % 7];

const OFFSETS = [-1, 0, 1];

const short = (first: string, second: string) =>
  intervalBetween({ letter: first, accidentals: 0 }, { letter: second, accidentals: 0 }).short;

export function IntervalDial({
  letters: [first, second],
  colors,
  onChange,
}: {
  letters: [string, string];
  /** Note 1's color, then note 2's, as on the circle. */
  colors: string[];
  onChange: (letters: [string, string]) => void;
}) {
  const move = (rows: number, columns: number) => onChange([shifted(first, rows), shifted(second, columns)]);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
    if (step) {
      event.preventDefault();
      move(step[0], step[1]);
    }
  };

  return (
    <div
      className="interval-dial"
      role="group"
      aria-label={`Notes: ${first} up to ${second}. Arrow keys change note 1 (up and down) and note 2 (left and right).`}
      onKeyDown={onKeyDown}
      style={{ '--note1-color': colors[0], '--note2-color': colors[1] } as CSSProperties}
    >
      <span className="interval-dial-corner" aria-hidden="true">
        <span className="interval-dial-axis-name is-note2">Note 2 →</span>
        <span className="interval-dial-axis-name is-note1">Note 1 ↓</span>
      </span>

      {OFFSETS.map((columns) => {
        const letter = shifted(second, columns);
        return (
          <button
            key={`top${columns}`}
            type="button"
            className={`interval-dial-axis is-note2${columns === 0 ? ' is-current' : ''}`}
            aria-label={columns === 0 ? `Note 2 is ${letter}` : `Make note 2 ${letter}`}
            onClick={() => move(0, columns)}
          >
            {letter}
          </button>
        );
      })}

      {OFFSETS.map((rows) => {
        const rowLetter = shifted(first, rows);
        return [
          <button
            key={`left${rows}`}
            type="button"
            className={`interval-dial-axis is-note1${rows === 0 ? ' is-current' : ''}`}
            aria-label={rows === 0 ? `Note 1 is ${rowLetter}` : `Make note 1 ${rowLetter}`}
            onClick={() => move(rows, 0)}
          >
            {rowLetter}
          </button>,
          ...OFFSETS.map((columns) => {
            const columnLetter = shifted(second, columns);
            const isCurrent = rows === 0 && columns === 0;
            return (
              <button
                key={`${rows},${columns}`}
                type="button"
                className={`interval-dial-cell${isCurrent ? ' is-current' : ''}`}
                aria-label={`${rowLetter} up to ${columnLetter}: ${short(rowLetter, columnLetter)}`}
                aria-current={isCurrent || undefined}
                onClick={() => move(rows, columns)}
              >
                {short(rowLetter, columnLetter)}
              </button>
            );
          }),
        ];
      })}
    </div>
  );
}
