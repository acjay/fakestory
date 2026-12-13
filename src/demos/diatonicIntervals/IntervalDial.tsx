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
 * interval. A toggle past the end of each axis expands it to all seven
 * letters, A to G in order (the body growing to match), or shrinks it back.
 *
 * When the notes change, the choice slides rather than jumps. On a shrunk
 * axis, the ring stays in the middle and the letters slide under it, like a
 * dial turning; on an expanded one, the ring slides to the new letter. The
 * body does the same, both ways at once, so a swap shows the ringed
 * interval moving to its inversion.
 */

import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';

import { prefersReducedMotion } from '../../motion';
import { Chevron } from '../Chevron';
import { intervalBetween, LETTERS } from '../intervalNames/model';

/** The letter `by` places from this one, wrapping round. */
const shifted = (letter: string, by: number) => LETTERS[(LETTERS.indexOf(letter) + by + 7) % 7];

/**
 * A shrunk axis shows the current letter and its neighbors, but draws three more each side,
 * out of sight, so its letters can slide by up to three (as far as a letter ever is, round
 * the seven) without a gap showing.
 */
const SHOWN = 1;
const HIDDEN = 3;
const OFFSETS = Array.from({ length: 2 * (SHOWN + HIDDEN) + 1 }, (_, i) => i - SHOWN - HIDDEN);

/** How long the letters and rings take to slide (matches the rings' transition in the CSS). */
const SLIDE_MS = 220;

/** The shortest way from one letter to another, round the seven: −3 to 3. */
const stepsBetween = (from: string, to: string) => ((LETTERS.indexOf(to) - LETTERS.indexOf(from) + 10) % 7) - 3;

/** A letter on an axis, as drawn: whether it's in view, and whether it's the current one. */
type AxisItem = { key: string; letter: string; isShown: boolean; isCurrent: boolean };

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
  // Which axes show all seven letters, rather than the current one and its neighbors.
  const [expanded, setExpanded] = useState({ 1: false, 2: false });

  const move = (rows: number, columns: number) => onChange([shifted(first, rows), shifted(second, columns)]);
  const choose = (note: 1 | 2, letter: string) => onChange(note === 1 ? [letter, second] : [first, letter]);

  /**
   * An axis's letters, in order: all seven, A to G, or the current one between its neighbors
   * (and more out of sight, to slide in).
   */
  const itemsOn = (note: 1 | 2): AxisItem[] => {
    const letter = note === 1 ? first : second;
    return expanded[note]
      ? LETTERS.map((each) => ({ key: each, letter: each, isShown: true, isCurrent: each === letter }))
      : OFFSETS.map((by) => ({
          key: String(by),
          letter: shifted(letter, by),
          isShown: Math.abs(by) <= SHOWN,
          isCurrent: by === 0,
        }));
  };

  /** Where the ring sits among the letters in view: in the middle when shrunk; at the letter when expanded. */
  const markerAt = (note: 1 | 2) => (expanded[note] ? LETTERS.indexOf(note === 1 ? first : second) : SHOWN);

  /** How far the strip of letters is pulled back, in letters, to put the ones in view in the window. */
  const hiddenBefore = (note: 1 | 2) => (expanded[note] ? 0 : HIDDEN);

  // The slide: on a shrunk axis, its letters (and the body's rows or columns) start where they
  // were and slide into place; the rings, moved by the CSS, slide on their own.
  const dial = useRef<HTMLDivElement>(null);
  const previous = useRef<[string, string]>([first, second]);
  useLayoutEffect(() => {
    const [wasFirst, wasSecond] = previous.current;
    previous.current = [first, second];
    const element = dial.current;
    if (!element || prefersReducedMotion() || (wasFirst === first && wasSecond === second)) {
      return;
    }

    const style = getComputedStyle(element);
    const width = parseFloat(style.getPropertyValue('--cell-width'));
    const height = parseFloat(style.getPropertyValue('--cell-height'));
    const rows = expanded[1] ? 0 : stepsBetween(wasFirst, first);
    const columns = expanded[2] ? 0 : stepsBetween(wasSecond, second);

    const slide = (selector: string, x: number, y: number, baseX: number, baseY: number) => {
      if (x === 0 && y === 0) return;
      element
        .querySelector<HTMLElement>(selector)
        ?.animate(
          [
            { transform: `translate(${baseX + x}px, ${baseY + y}px)` },
            { transform: `translate(${baseX}px, ${baseY}px)` },
          ],
          { duration: SLIDE_MS, easing: 'ease-in-out' },
        );
    };
    slide('.is-note2 .interval-dial-strip', columns * width, 0, -hiddenBefore(2) * width, 0);
    slide('.is-note1 .interval-dial-strip', 0, rows * height, 0, -hiddenBefore(1) * height);
    slide(
      '.interval-dial-body .interval-dial-strip',
      columns * width,
      rows * height,
      -hiddenBefore(2) * width,
      -hiddenBefore(1) * height,
    );
  }, [first, second]);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
    if (step) {
      event.preventDefault();
      move(step[0], step[1]);
    }
  };

  /**
   * One axis as a dial of its own: an arrow, its letters (the current one ringed), an arrow;
   * then, outside the track, the toggle between three letters and all seven.
   */
  const axis = (note: 1 | 2) => {
    const letter = note === 1 ? first : second;
    const which = note === 1 ? 'bottom' : 'top';
    const shift = (by: number) => (note === 1 ? move(by, 0) : move(0, by));
    const [back, on] = note === 1 ? (['up', 'down'] as const) : (['left', 'right'] as const);
    const isExpanded = expanded[note];
    return (
      <div className={`interval-dial-axis-wrap is-note${note}`}>
        <div
          className={`interval-dial-axis is-note${note}`}
          role="group"
          aria-label={note === 1 ? 'Bottom note' : 'Top note'}
        >
          <button
            type="button"
            className="interval-dial-arrow"
            aria-label={`Make the ${which} note ${shifted(letter, -1)}`}
            onClick={() => shift(-1)}
          >
            <Chevron direction={back} />
          </button>
          {/* The letters in view, through a window: the ring over the current one, the strip sliding under it. */}
          <div className="interval-dial-window">
            <div
              className="interval-dial-strip"
              style={stripStyle(note === 1 ? 0 : hiddenBefore(2), note === 1 ? hiddenBefore(1) : 0)}
            >
              {itemsOn(note).map((item) =>
                item.isCurrent ? (
                  <output
                    key={item.key}
                    className="interval-dial-letter is-current"
                    aria-label={`The ${which} note is ${letter}`}
                  >
                    {letter}
                  </output>
                ) : (
                  <button
                    key={item.key}
                    type="button"
                    className="interval-dial-letter"
                    tabIndex={-1}
                    aria-hidden="true"
                    onClick={() => choose(note, item.letter)}
                  >
                    {item.letter}
                  </button>
                ),
              )}
            </div>
            <span
              className="interval-dial-marker"
              aria-hidden="true"
              style={markerStyle(note === 1 ? 0 : markerAt(2), note === 1 ? markerAt(1) : 0)}
            />
          </div>
          <button
            type="button"
            className="interval-dial-arrow"
            aria-label={`Make the ${which} note ${shifted(letter, 1)}`}
            onClick={() => shift(1)}
          >
            <Chevron direction={on} />
          </button>
        </div>
        <button
          type="button"
          className="interval-dial-expand"
          aria-expanded={isExpanded}
          aria-label={isExpanded ? `Show three ${which} notes` : `Show all seven ${which} notes`}
          title={isExpanded ? 'Show three notes' : 'Show all seven notes'}
          onClick={() => setExpanded((current) => ({ ...current, [note]: !current[note] }))}
        >
          <span aria-hidden="true">{isExpanded ? '−' : '+'}</span>
        </button>
      </div>
    );
  };

  const rows = itemsOn(1);
  const columns = itemsOn(2);
  const shownRows = rows.filter((item) => item.isShown).length;
  const shownColumns = columns.filter((item) => item.isShown).length;

  return (
    <div className="interval-dial-scroll">
      <div
        ref={dial}
        className="interval-dial"
        role="group"
        aria-label={`Notes: ${first} up to ${second}. Arrow keys change the bottom note (up and down) and the top note (left and right).`}
        onKeyDown={onKeyDown}
        style={
          {
            '--note1-color': colors[0],
            '--note2-color': colors[1],
            '--rows': shownRows,
            '--columns': shownColumns,
            '--strip-rows': rows.length,
            '--strip-columns': columns.length,
          } as CSSProperties
        }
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
          <div className="interval-dial-window">
            <div className="interval-dial-strip" style={stripStyle(hiddenBefore(2), hiddenBefore(1))}>
              {rows.flatMap((row) =>
                columns.map((column) => {
                  const name = short(row.letter, column.letter);
                  const key = `${row.key}-${column.key}`;
                  if (row.isCurrent && column.isCurrent) {
                    return (
                      <output
                        key={key}
                        className="interval-dial-cell is-current"
                        aria-label={`${first} up to ${second}: ${name}`}
                      >
                        {name}
                      </output>
                    );
                  }
                  // Out of sight, waiting to slide in: not for clicking, tabbing to or reading out.
                  const isShown = row.isShown && column.isShown;
                  return (
                    <button
                      key={key}
                      type="button"
                      className="interval-dial-cell"
                      aria-label={isShown ? `${row.letter} up to ${column.letter}: ${name}` : undefined}
                      aria-hidden={isShown ? undefined : true}
                      tabIndex={isShown ? undefined : -1}
                      onClick={() => onChange([row.letter, column.letter])}
                    >
                      {name}
                    </button>
                  );
                }),
              )}
            </div>
            <span className="interval-dial-marker" aria-hidden="true" style={markerStyle(markerAt(2), markerAt(1))} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** A strip of letters or cells, pulled back so the ones in view are in its window. */
const stripStyle = (columns: number, rows: number): CSSProperties => ({
  transform: `translate(calc(var(--cell-width) * ${-columns}), calc(var(--cell-height) * ${-rows}))`,
});

/** The ring over the current letter or interval, by its place among the ones in view. */
const markerStyle = (column: number, row: number): CSSProperties => ({
  transform: `translate(calc(var(--cell-width) * ${column}), calc(var(--cell-height) * ${row}))`,
});
