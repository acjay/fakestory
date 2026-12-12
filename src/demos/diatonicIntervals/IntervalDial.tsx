/**
 * A two-way dial for picking two notes at once: a 3×3 window onto the table
 * of intervals between the seven natural notes. The bottom note (note 1)
 * runs down the left axis and the top note (note 2) across the top, each showing the current letter with its
 * neighbors (wrapping from G round to A). Each cell names the interval from
 * its row's note up to its column's, and the middle one, ringed, is the pair
 * chosen now. Each axis is a dial of its own, styled like the step dial;
 * the other intervals are faint, there to show what's next to the current
 * pair. Clicking a cell, an axis letter or an arrow moves there, as do the
 * arrow keys. A button in the corner swaps the two notes, inverting the
 * interval.
 */

import { type CSSProperties, type KeyboardEvent } from 'react';

import { intervalBetween, LETTERS } from '../intervalNames/model';
import { Chevron } from '../Chevron';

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

  /** One axis as a dial of its own: an arrow, the letters either side of the current one (ringed), an arrow. */
  const axis = (note: 1 | 2) => {
    const letter = note === 1 ? first : second;
    const shift = (by: number) => (note === 1 ? move(by, 0) : move(0, by));
    const [back, on] = note === 1 ? (['up', 'down'] as const) : (['left', 'right'] as const);
    return (
      <div
        className={`interval-dial-axis is-note${note}`}
        role="group"
        aria-label={note === 1 ? 'Bottom note' : 'Top note'}
      >
        <button
          type="button"
          className="interval-dial-arrow"
          aria-label={`Make the ${note === 1 ? 'bottom' : 'top'} note ${shifted(letter, -1)}`}
          onClick={() => shift(-1)}
        >
          <Chevron direction={back} />
        </button>
        {OFFSETS.map((by) =>
          by === 0 ? (
            <output
              key={by}
              className="interval-dial-letter is-current"
              aria-label={`The ${note === 1 ? 'bottom' : 'top'} note is ${letter}`}
            >
              {letter}
            </output>
          ) : (
            <button
              key={by}
              type="button"
              className="interval-dial-letter"
              tabIndex={-1}
              aria-hidden="true"
              onClick={() => shift(by)}
            >
              {shifted(letter, by)}
            </button>
          ),
        )}
        <button
          type="button"
          className="interval-dial-arrow"
          aria-label={`Make the ${note === 1 ? 'bottom' : 'top'} note ${shifted(letter, 1)}`}
          onClick={() => shift(1)}
        >
          <Chevron direction={on} />
        </button>
      </div>
    );
  };

  return (
    <div
      className="interval-dial"
      role="group"
      aria-label={`Notes: ${first} up to ${second}. Arrow keys change the bottom note (up and down) and the top note (left and right).`}
      onKeyDown={onKeyDown}
      style={{ '--note1-color': colors[0], '--note2-color': colors[1] } as CSSProperties}
    >
      <button
        type="button"
        className="interval-dial-swap"
        aria-label={`Swap the notes, to invert the interval: ${second} up to ${first}`}
        title="Swap the notes (invert the interval)"
        onClick={() => onChange([second, first])}
      >
        <span aria-hidden="true">⇅</span>
      </button>
      <span className="interval-dial-axis-name is-note2" aria-hidden="true">
        Top note
      </span>
      <span className="interval-dial-axis-name is-note1" aria-hidden="true">
        Bottom note
      </span>
      {axis(2)}
      {axis(1)}

      <div className="interval-dial-body">
        {OFFSETS.flatMap((rows) =>
          OFFSETS.map((columns) => {
            const rowLetter = shifted(first, rows);
            const columnLetter = shifted(second, columns);
            const name = short(rowLetter, columnLetter);
            return rows === 0 && columns === 0 ? (
              <output
                key="current"
                className="interval-dial-cell is-current"
                aria-label={`${first} up to ${second}: ${name}`}
              >
                {name}
              </output>
            ) : (
              <button
                key={`${rows},${columns}`}
                type="button"
                className="interval-dial-cell"
                aria-label={`${rowLetter} up to ${columnLetter}: ${name}`}
                onClick={() => move(rows, columns)}
              >
                {name}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
