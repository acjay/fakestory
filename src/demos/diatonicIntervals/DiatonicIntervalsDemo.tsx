/**
 * Diatonic interval names: pick two natural notes and see the interval from
 * the first up to the second named, with how far it goes counted two ways.
 * The octave circle shows the seven natural notes, and the five sharps
 * between them as small, pale, unlabeled marks. An arc outside the ring
 * brackets the natural notes the interval spans; hops inside it count the
 * chromatic steps. A table beside the circle puts the counts side by side:
 * steps taken, and notes spanned (one more, since both ends count).
 */

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';

import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { useNotePlayer } from '../useNotePlayer';
import { useTimers } from '../useTimers';
import { NoteLabel, NoteLetterTitle } from '../views/NoteLabel';
import { LETTERS } from '../intervalNames/model';
import { IntervalDial } from './IntervalDial';
import { letterName, type FifthsNote } from '../sharps/model';
import {
  CHROMATIC,
  CHROMATIC_BY_PITCH,
  centsAtStep,
  isNatural,
  isOneLetterApart,
  lettersFromParams,
  noteFor,
  spanBetween,
  type Place,
} from './model';
import { useSpanMotion, type SpanPlace } from './useSpanMotion';

import '../demo.css';
import '../views/OctaveCircle.css';
import '../intervalNames/intervalNames.css';
import './diatonicIntervals.css';

/** What the two notes are called: the interval goes from the bottom one up to the top one. */
const NOTE_NAMES = ['Bottom note', 'Top note'];

/** Each note's color: its picker's edge, and its ring on the circle. */
const COLORS = ['#e8590c', '#1c7ed6'];

/**
 * How the interval plays: the bottom note held (and the next note following straight on), each
 * natural note between short and detached, the top note held, a breath, then both together.
 */
const HELD_MS = 700;
const SHORT_MS = 110;
const SHORT_STEP_MS = 220;
const TOP_MS = 1000;
const PAUSE_MS = 250;

// The circle's geometry, matching the shared octave circle's.
const CENTER = 200;
const RADIUS = 140;
const NOTE_RADIUS = 20;
const SHARP_RADIUS = 7;
/** Names sit clear of the wider (dashed) ring around the top note. */
const NAME_RADIUS = RADIUS + 50;

/** The diatonic arc: outside the names, from just before the first note to just past the second. */
const SPAN_RADIUS = NAME_RADIUS + 30;
const SPAN_LABEL_RADIUS = SPAN_RADIUS + 20;
const SPAN_PAD_CENTS = 40;

/** The chromatic hops: inside the ring, each dipping toward the middle. */
const HOP_RADIUS = RADIUS - NOTE_RADIUS - 6;
const HOP_DIP_RADIUS = HOP_RADIUS - 18;
const HOP_LABEL_RADIUS = HOP_DIP_RADIUS - 14;

const VIEW = { left: -60, top: -60, size: 520 };

/** A place on the circle, by cents above α (at the top, going clockwise), at a radius. */
function at(cents: number, radius: number): [number, number] {
  const angle = (cents / 1200) * 2 * Math.PI;
  return [CENTER + radius * Math.sin(angle), CENTER - radius * Math.cos(angle)];
}

export function DiatonicIntervalsDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [letters, setLetters] = useState(() => lettersFromParams(params));
  const { tone, playing, error, play } = useNotePlayer();
  const sequence = useTimers();

  const { interval, chromatic, diatonic } = spanBetween(letters[0], letters[1]);
  const [first, second] = letters.map(noteFor);

  // The interval as the circle draws it, moving to each new pair of notes (see useSpanMotion).
  const previous = useRef(letters);
  const isOneStep = isOneLetterApart(previous.current, letters);
  useEffect(() => {
    previous.current = letters;
  }, [letters]);
  const place = useSpanMotion(CHROMATIC_BY_PITCH.indexOf(first), chromatic.length - 1, isOneStep);

  function choose(index: number, letter: string) {
    sequence.clear();
    setLetters((current) => current.map((each, i) => (i === index ? letter : each)) as [string, string]);
  }

  function chooseBoth(next: [string, string]) {
    sequence.clear();
    setLetters(next);
  }

  const frequencyOf = (cents: number) => tone.baseFrequency * 2 ** (cents / 1200);

  function playNote(note: FifthsNote) {
    void play(frequencyOf(note.cents), { id: note.id, text: `Playing ${letterName(note.fifths)}` });
  }

  /**
   * The bottom note held, the natural notes on the way up short and detached,
   * the top note held, then both together: a walk up the span, then the interval.
   */
  function playInterval() {
    sequence.clear();
    const low = frequencyOf(first.cents);
    const frequencyAt = (place: Place) => low * 2 ** ((place.cents - diatonic[0].cents) / 1200);
    const high = low * 2 ** (interval.cents / 1200);
    const text = `Playing ${letters[0]} up to ${letters[1]}`;
    const middle = diatonic.slice(1, -1);
    const topAt = HELD_MS + middle.length * SHORT_STEP_MS;

    sequence.at(0, () => void play(low, { id: first.id, text }, { articulation: 'sustain', duration: HELD_MS / 1000 }));
    middle.forEach((place, index) =>
      sequence.at(
        HELD_MS + index * SHORT_STEP_MS,
        () =>
          void play(
            frequencyAt(place),
            { id: place.note.id, text },
            { articulation: 'sustain', duration: SHORT_MS / 1000 },
          ),
      ),
    );
    sequence.at(
      topAt,
      () => void play(high, { id: second.id, text }, { articulation: 'sustain', duration: TOP_MS / 1000 }),
    );
    sequence.at(
      topAt + TOP_MS + PAUSE_MS,
      () => void play([low, high], { id: 'both', ids: [first.id, second.id], text }),
    );
  }

  const playingIds = playing?.ids ?? (playing?.id ? [playing.id] : []);
  const steps = (count: number, kind: string) => `${count} ${kind} step${count === 1 ? '' : 's'}`;
  const notes = (count: number, kind: string) => `${count} ${kind} note${count === 1 ? '' : 's'}`;

  return (
    <div className="demo diatonic-intervals-demo">
      <DemoHeader title={title} />

      {/* Four quadrants: the notes' picker and the circle on top; the interval and its counts below. */}
      <div className="diatonic-intervals-quadrants">
        <div className="diatonic-intervals-explorer">
          {params.get('picker') === 'dial' ? (
            <IntervalDial letters={letters} colors={COLORS} onChange={chooseBoth} />
          ) : (
            <div className="interval-names-pickers">
              {letters.map((letter, index) => (
                <fieldset
                  key={index}
                  className="interval-names-picker"
                  style={{ '--picker-color': COLORS[index] } as CSSProperties}
                >
                  <legend>
                    {NOTE_NAMES[index]}: <strong>{letter}</strong>
                  </legend>
                  <div
                    className="demo-segmented demo-segmented-compact"
                    role="group"
                    aria-label={`${NOTE_NAMES[index]} letter`}
                  >
                    {LETTERS.map((each) => (
                      <button
                        key={each}
                        type="button"
                        aria-pressed={letter === each}
                        onClick={() => choose(index, each)}
                      >
                        {each}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          )}
        </div>

        <div className="diatonic-intervals-circle">
          <SpanCircle
            place={place}
            playingIds={playingIds}
            onActivate={playNote}
            label={`Octave circle with the natural notes and the sharps between them. ${letters[0]} is ringed as the bottom note and ${letters[1]} as the top note: ${interval.name}, spanning ${notes(diatonic.length, 'natural')} and ${steps(chromatic.length - 1, 'chromatic')}.`}
          />
        </div>

        <div className="diatonic-intervals-result">
          <output className="diatonic-intervals-name" aria-live="polite">
            {letters[0]} up to {letters[1]}: <strong>{interval.name}</strong> ({interval.short})
          </output>
          <button type="button" onClick={playInterval}>
            ▶ Play the interval
          </button>
        </div>

        <table className="diatonic-intervals-table">
          <tbody>
            <tr>
              <th scope="row">Diatonic steps taken</th>
              <td>{diatonic.length - 1}</td>
            </tr>
            <tr>
              <th scope="row">Diatonic notes spanned</th>
              <td>{diatonic.length}</td>
            </tr>
            <tr className="diatonic-intervals-group">
              <th scope="row">Chromatic steps taken</th>
              <td>{chromatic.length - 1}</td>
            </tr>
            <tr>
              <th scope="row">Chromatic notes spanned</th>
              <td>{chromatic.length}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <DemoError error={error} />
    </div>
  );
}

/**
 * The octave circle for this demo: the natural notes as the shared circle
 * draws them, the sharps as small pale marks, both chosen notes ringed, the
 * diatonic arc outside and the chromatic hops inside.
 */
function SpanCircle({
  place,
  playingIds,
  onActivate,
  label,
}: {
  /** Where the interval is drawn: it moves when the notes change. */
  place: SpanPlace;
  playingIds: string[];
  onActivate: (note: FifthsNote) => void;
  label: string;
}) {
  const { low, high, reach } = place;
  const start = centsAtStep(low);
  const end = centsAtStep(high);

  // The natural notes inside the interval as it's drawn: its bracket's count, as it grows or shrinks.
  const EPSILON = 0.001;
  const firstWhole = Math.ceil(low - EPSILON);
  const diatonicCount = Array.from({ length: Math.max(0, Math.floor(high + EPSILON) - firstWhole + 1) }, (_, k) =>
    isNatural(CHROMATIC_BY_PITCH[(((firstWhole + k) % 12) + 12) % 12]),
  ).filter(Boolean).length;

  // Each chromatic step the interval covers, even partly: drawn as far as it reaches.
  const hops = Array.from({ length: Math.max(0, Math.ceil(high - EPSILON) - Math.floor(low + EPSILON)) }, (_, k) => {
    const step = Math.floor(low + EPSILON) + k;
    return { step, from: Math.max(0, low - step), to: Math.min(1, high - step) };
  }).filter((hop) => hop.to - hop.from > EPSILON);

  const onKey = (note: FifthsNote) => (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onActivate(note);
    }
  };

  return (
    <svg
      className="octave-circle diatonic-intervals-svg"
      viewBox={`${VIEW.left} ${VIEW.top} ${VIEW.size} ${VIEW.size}`}
      role="group"
      aria-label={label}
    >
      <circle className="octave-circle-ring" cx={CENTER} cy={CENTER} r={RADIUS} />

      <g aria-hidden="true">
        <SpanArc from={start - SPAN_PAD_CENTS} to={end + reach * SPAN_PAD_CENTS} />
        {/* The count shows once the bracket is open, not while it's folded to a tick. */}
        <text
          className="diatonic-intervals-span-label"
          {...xy(at((start + end) / 2, SPAN_LABEL_RADIUS))}
          opacity={Math.max(0, reach)}
        >
          {diatonicCount}
        </text>

        {hops.map((hop) => (
          <Hop
            key={hop.step}
            from={centsAtStep(hop.step)}
            to={centsAtStep(hop.step + 1)}
            drawn={[hop.from, hop.to]}
            count={hop.from < EPSILON && hop.to > 1 - EPSILON ? hop.step - firstWhole + 1 : undefined}
          />
        ))}
      </g>

      {CHROMATIC.filter((note) => !isNatural(note)).map((note) => (
        <circle
          key={note.id}
          className="diatonic-intervals-sharp"
          {...cxy(at(note.cents, RADIUS))}
          r={SHARP_RADIUS}
          aria-hidden="true"
        />
      ))}

      {CHROMATIC.filter(isNatural).map((note) => (
        <text
          key={`name-${note.id}`}
          className="octave-circle-name"
          {...xy(at(note.cents, NAME_RADIUS))}
          aria-hidden="true"
        >
          {letterName(note.fifths)}
        </text>
      ))}

      {[start, end].map((cents, index) => (
        <circle
          key={index}
          className={`octave-circle-ring-sounding${index === 1 ? ' is-dashed' : ''}`}
          {...cxy(at(cents, RADIUS))}
          r={NOTE_RADIUS + 7 + (index === 1 ? 5 : 0)}
          stroke={COLORS[index]}
          aria-hidden="true"
        />
      ))}

      {CHROMATIC.filter(isNatural).map((note) => {
        const [x, y] = at(note.cents, RADIUS);
        const isPlaying = playingIds.includes(note.id);
        return (
          <g
            key={note.id}
            className={`octave-circle-note${isPlaying ? ' octave-circle-note-playing' : ''}`}
            role="button"
            tabIndex={0}
            aria-label={`Play ${letterName(note.fifths)}`}
            onClick={() => onActivate(note)}
            onKeyDown={onKey(note)}
          >
            <NoteLetterTitle name={note.label} />
            <circle className="octave-circle-focus" cx={x} cy={y} r={NOTE_RADIUS + 4} />
            <circle cx={x} cy={y} r={NOTE_RADIUS} fill={note.color.css} />
            <NoteLabel
              name={note.label}
              x={x}
              y={y}
              fill={note.color.text}
              fontSize={16}
              className="octave-circle-label"
            />
          </g>
        );
      })}
    </svg>
  );
}

/** The bracket outside the ring: an arc over the spanned notes, with short ticks in at each end. */
function SpanArc({ from, to }: { from: number; to: number }) {
  const [x1, y1] = at(from, SPAN_RADIUS);
  const [x2, y2] = at(to, SPAN_RADIUS);
  const [tx1, ty1] = at(from, SPAN_RADIUS - 10);
  const [tx2, ty2] = at(to, SPAN_RADIUS - 10);
  const largeArc = to - from > 600 ? 1 : 0;
  return (
    <path
      className="diatonic-intervals-span"
      d={`M ${tx1} ${ty1} L ${x1} ${y1} A ${SPAN_RADIUS} ${SPAN_RADIUS} 0 ${largeArc} 1 ${x2} ${y2} L ${tx2} ${ty2}`}
    />
  );
}

/**
 * One chromatic step, inside the ring: a hop from one note to the next, dipping toward the middle.
 * `drawn` is the part of it to draw, from 0 to 1 along it, while the interval grows or shrinks
 * over it; it's numbered once it's whole.
 */
function Hop({
  from,
  to,
  drawn: [drawnFrom, drawnTo],
  count,
}: {
  from: number;
  to: number;
  drawn: [number, number];
  count?: number;
}) {
  const [x1, y1] = at(from, HOP_RADIUS);
  const [x2, y2] = at(to, HOP_RADIUS);
  const [cx, cy] = at((from + to) / 2, HOP_DIP_RADIUS * 2 - HOP_RADIUS);
  return (
    <>
      <path
        className="diatonic-intervals-hop"
        d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
        pathLength={1}
        strokeDasharray={drawnFrom > 0 || drawnTo < 1 ? `${drawnTo - drawnFrom} 2` : undefined}
        strokeDashoffset={drawnFrom > 0 ? -drawnFrom : undefined}
      />
      {count !== undefined && (
        <text className="diatonic-intervals-hop-label" {...xy(at((from + to) / 2, HOP_LABEL_RADIUS))}>
          {count}
        </text>
      )}
    </>
  );
}

const xy = ([x, y]: [number, number]) => ({ x, y });
const cxy = ([cx, cy]: [number, number]) => ({ cx, cy });
