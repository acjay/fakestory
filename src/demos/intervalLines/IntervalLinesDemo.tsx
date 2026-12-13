/**
 * Interval lines: a stack of number lines over the same notes, each lighting
 * up one pair and the interval between them, with a button beside it to play
 * the pair. Every other note is faded, but the gaps between neighbors stay
 * labeled, so you can see what each interval is made of. Built to show the
 * ascending fifths among the seven notes, and the one that isn't perfect.
 *
 * As elsewhere, Shift plays a pair an octave up, Ctrl/⌘ an octave down.
 */

import { useState, type MouseEvent } from 'react';

import { noteFrequency } from '../../music/notes';
import { formatDistance, spokenDistance, type PitchUnits } from '../../music/pitchDistances';
import { usePitchUnits } from '../../pitchUnits';
import { DemoError } from '../DemoError';
import { ScrollBox } from '../ScrollBox';
import { DemoHeader } from '../DemoHeader';
import { MathText } from '../MathText';
import { OCTAVE_SHORTCUTS, octaveFor } from '../scaleGenerator/model';
import { useNotePlayer } from '../useNotePlayer';
import { NoteLabel, NoteLetterTitle } from '../views/NoteLabel';
import { isOddSize, notesFromParams, pairsFromParams, type IntervalPair, type LineNote } from './model';

import '../demo.css';
import './intervalLines.css';

export function IntervalLinesDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [notes] = useState(() => notesFromParams(params));
  const [pairs] = useState(() => pairsFromParams(params));
  const { tone, playing, error, play } = useNotePlayer();
  const units = usePitchUnits();

  /** Play a pair together, an octave up or down with Shift or Ctrl/⌘ held. */
  function playPair(pair: IntervalPair, event: MouseEvent) {
    const octave = octaveFor(0, { shift: event.shiftKey, down: event.ctrlKey || event.metaKey });

    void play(
      [pair.lower, pair.upper].map((n) => noteFrequency(n.note, tone.baseFrequency) * 2 ** octave),
      { id: pair.label, text: `Playing ${pair.lower.shown} and ${pair.upper.shown}` },
    );
  }

  return (
    <div className="demo interval-lines-demo">
      <DemoHeader title={title} />

      {/* Wider than a phone: the lines scroll sideways together, buttons and all. */}
      <ScrollBox className="interval-lines-scroll">
        <ul className="interval-lines">
          {pairs.map((pair) => {
            const isSounding = playing?.id === pair.label;
            const size = spokenDistance(formatDistance(pair.cents, units));

            return (
              <li key={pair.label} className="interval-line">
                <button
                  type="button"
                  className="note-button interval-line-play"
                  aria-label={`Play ${pair.lower.shown} and ${pair.upper.shown} together, ${size} apart`}
                  aria-description={OCTAVE_SHORTCUTS}
                  title={OCTAVE_SHORTCUTS}
                  aria-pressed={isSounding}
                  onClick={(event) => playPair(pair, event)}
                >
                  <span aria-hidden="true">▶</span>
                  {/* The two notes as their circles, as on the lines. */}
                  {[pair.lower, pair.upper].map((n) => (
                    <span
                      key={n.name}
                      className="note-button-swatch interval-line-swatch"
                      style={{ background: n.color.css, color: n.color.text }}
                    >
                      <MathText text={n.shown} />
                    </span>
                  ))}
                </button>
                <IntervalLine
                  notes={notes}
                  pair={pair}
                  isOdd={isOddSize(pair, pairs)}
                  isSounding={isSounding}
                  units={units}
                />
              </li>
            );
          })}
        </ul>
      </ScrollBox>

      <DemoError error={error} />
    </div>
  );
}

const WIDTH = 600;
const HEIGHT = 66;
const MARGIN = 16;
const LINE_Y = 38;
const MARK_RADIUS = 11;

/**
 * One line: every note along it by cents, faded except the pair; an arc
 * over the pair labeled with its interval, and the gaps between neighbors
 * labeled below, those inside the interval in full.
 */
function IntervalLine({
  notes,
  pair,
  isOdd,
  isSounding,
  units,
}: {
  notes: LineNote[];
  pair: IntervalPair;
  isOdd: boolean;
  isSounding: boolean;
  units: PitchUnits;
}) {
  const low = notes[0]?.cents ?? 0;
  const span = (notes[notes.length - 1]?.cents ?? 1) - low || 1;
  const x = (cents: number) => MARGIN + ((cents - low) / span) * (WIDTH - 2 * MARGIN);

  const isInPair = (n: LineNote) => n.name === pair.lower.name || n.name === pair.upper.name;
  const isInside = (cents: number) => cents >= pair.lower.cents - 0.5 && cents <= pair.upper.cents + 0.5;

  const [x1, x2] = [x(pair.lower.cents), x(pair.upper.cents)];
  const arcTop = LINE_Y - MARK_RADIUS - 2;

  return (
    <svg
      className={`interval-line-view${isOdd ? ' is-odd' : ''}`}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={`${pair.lower.shown} to ${pair.upper.shown}: ${spokenDistance(formatDistance(pair.cents, units))}`}
    >
      {/* The line, between the notes rather than through them, since faded notes are see-through:
          heavier across the interval's stretch. */}
      {notes.slice(1).map((n, i) => {
        const previous = notes[i];
        const inside = isInside(previous.cents) && isInside(n.cents);
        return (
          <line
            key={n.name}
            className={inside ? 'interval-line-span' : 'interval-line-axis'}
            x1={x(previous.cents) + MARK_RADIUS}
            y1={LINE_Y}
            x2={x(n.cents) - MARK_RADIUS}
            y2={LINE_Y}
          />
        );
      })}

      {/* An arc over the interval, with its size. */}
      <path className="interval-line-arc" d={`M ${x1} ${arcTop} Q ${(x1 + x2) / 2} ${arcTop - 22} ${x2} ${arcTop}`} />
      <text className="interval-line-size" x={(x1 + x2) / 2} y={11}>
        {formatDistance(pair.cents, units, { signed: true })}
      </text>

      {/* The gaps between neighbors, those inside the interval in full. */}
      {notes.slice(1).map((n, i) => {
        const previous = notes[i];
        const inside = isInside(previous.cents) && isInside(n.cents);
        return (
          <text
            key={n.name}
            className={`interval-line-gap${inside ? '' : ' is-faded'}`}
            x={(x(previous.cents) + x(n.cents)) / 2}
            y={HEIGHT - 4}
          >
            {formatDistance(n.cents - previous.cents, units, { signed: true, withUnit: false })}
          </text>
        );
      })}

      {/* The notes, faded except the pair. */}
      {notes.map((n) => (
        <g key={n.name} className={isInPair(n) ? (isSounding ? 'is-sounding' : undefined) : 'is-faded'}>
          <NoteLetterTitle name={n.shown} />
          {isInPair(n) && isSounding && (
            <circle className="note-pulse" cx={x(n.cents)} cy={LINE_Y} r={MARK_RADIUS} stroke={n.color.css} />
          )}
          <circle className="interval-line-mark" cx={x(n.cents)} cy={LINE_Y} r={MARK_RADIUS} fill={n.color.css} />
          <NoteLabel
            name={n.shown}
            x={x(n.cents)}
            y={LINE_Y}
            fill={n.color.text}
            fontSize={11}
            className="interval-line-label"
          />
        </g>
      ))}
    </svg>
  );
}
