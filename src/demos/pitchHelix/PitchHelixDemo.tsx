/**
 * The pitch helix (see model.ts): a scale wound up a helix, one turn per
 * octave, seen from the side with one note at the front. Up and down turn
 * the helix and shift it until the next note is at the front, then play it,
 * from the lowest note the ear can hear to the highest. Every note of a
 * pitch class stays in its column, so octaves are always lined up.
 */

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';

import { formatFrequency } from '../../music/dynamicNumbers';
import { noteToLatex } from '../../music/noteMath';
import { MathExpression } from '../../MathExpression';
import { CENTS_PER_OCTAVE } from '../../music/pitch';
import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { useNotePlayer } from '../useNotePlayer';
import { NoteLabel, NoteLetterTitle } from '../views/NoteLabel';
import {
  ease,
  helixNotes,
  nearestIndex,
  OCTAVE_HEIGHT,
  place,
  RADIUS,
  REACH,
  sizeFromParams,
  startIndexFromParams,
  type HelixNote,
  type Placed,
} from './model';

import '../demo.css';
import './pitchHelix.css';

/** How long the helix takes to turn from one note to the next. */
const TURN_MS = 450;

/** The notes' marks: this size at the very front, smaller toward the back. */
const MARK_RADIUS = 17;

/** The view: wide enough for the helix and its marks; tall enough for its reach up and down. */
const HALF_WIDTH = RADIUS + MARK_RADIUS + 12;
const HALF_HEIGHT = REACH * OCTAVE_HEIGHT;

/**
 * The view's middle, a little above the front note: in perspective the octave
 * above looks taller than the one below, so this keeps them both in view.
 */
const MIDDLE_Y = (place(CENTS_PER_OCTAVE, 0).y + place(-CENTS_PER_OCTAVE, 0).y) / 2;
const TOP_Y = MIDDLE_Y - HALF_HEIGHT;

/**
 * How far past the reach, in cents, the helix is drawn: the back of it looks
 * higher than the front, so it comes into view from farther below.
 */
const OVERDRAW = 1800;

/** How many 10-cent steps of the strand are drawn at one thickness. */
const STEPS_PER_LENGTH = 6;

export function PitchHelixDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [size] = useState(() => sizeFromParams(params));
  const { tone, playing, error, play } = useNotePlayer();

  // Every note in hearing, at the reader's base tone, and which one is at the front, by its pitch:
  // a note's cents above the base stay the same when the base tone changes, though the range doesn't.
  const notes = useMemo(() => helixNotes(size, tone.baseFrequency), [size, tone.baseFrequency]);
  const [frontCents, setFrontCents] = useState(() => notes[startIndexFromParams(params, notes)].cents);
  const index = nearestIndex(notes, frontCents);
  const front = notes[index];
  const below = notes[index - 1];
  const above = notes[index + 1];

  // Where the helix is turned to now, as the cents at the front: easing toward the front note.
  const viewCents = useTurning(front, (arrived) => playNote(arrived));

  function playNote(each: HelixNote) {
    void play(each.hertz, { id: each.id, text: `Playing ${each.label} (${formatFrequency(each.hertz)} Hz)` });
  }

  const step = (direction: -1 | 1) => {
    const next = direction === 1 ? above : below;
    if (next) {
      setFrontCents(next.cents);
    }
  };

  return (
    <div className="demo pitch-helix-demo">
      <DemoHeader title={title} />

      <Helix
        notes={notes}
        viewCents={viewCents}
        front={front}
        playingId={playing?.id ?? null}
        onChoose={(each) => setFrontCents(each.cents)}
      />

      {/* Down, the note at the front, and up: each step turns the helix to the next note and plays it. */}
      <div className="pitch-helix-controls">
        <div className="note-stepper-track" role="group" aria-label="Step through the notes">
          <button
            type="button"
            className="note-stepper-shift"
            disabled={!below}
            aria-label={
              below ? `Down to ${below.label}, ${formatFrequency(below.hertz)} hertz` : 'Lowest note in hearing'
            }
            onClick={() => step(-1)}
          >
            <span aria-hidden="true">↓</span>
            {below && <NoteDot note={below} />}
          </button>
          <output className="pitch-helix-front" aria-live="polite">
            <NoteDot note={front} isCurrent />
            <span className="pitch-helix-hertz">{formatFrequency(front.hertz)} Hz</span>
          </output>
          <button
            type="button"
            className="note-stepper-shift"
            disabled={!above}
            aria-label={
              above ? `Up to ${above.label}, ${formatFrequency(above.hertz)} hertz` : 'Highest note in hearing'
            }
            onClick={() => step(1)}
          >
            {above && <NoteDot note={above} />}
            <span aria-hidden="true">↑</span>
          </button>
        </div>
      </div>

      <DemoError error={error} />
    </div>
  );
}

/**
 * The cents at the front of the helix, turning toward a note whenever it
 * changes: eased over TURN_MS, from wherever it is (even partway through
 * another turn), then `onArrive` with the note. At once, without motion,
 * for readers who'd rather not have it. Not on the first draw: the helix
 * starts there, silently.
 */
function useTurning(target: HelixNote, onArrive: (note: HelixNote) => void): number {
  const [viewCents, setViewCents] = useState(target.cents);
  const current = useRef(target.cents);
  const isFirst = useRef(true);

  // The latest note and callback, without restarting the turn when only they change: the
  // notes are made again when the base tone changes, but the front one stays where it was.
  const latest = useRef({ target, onArrive });
  latest.current = { target, onArrive };
  const arrive = () => latest.current.onArrive(latest.current.target);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }

    const from = current.current;
    const to = target.cents;
    if (from === to) {
      return;
    }

    const show = (cents: number) => {
      current.current = cents;
      setViewCents(cents);
    };

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(to);
      arrive();
      return;
    }

    let frame = requestAnimationFrame(function tick(startedAt) {
      const turn = (now: number) => {
        const t = Math.min(1, (now - startedAt) / TURN_MS);
        show(from + (to - from) * ease(t));
        if (t < 1) {
          frame = requestAnimationFrame(turn);
        } else {
          arrive();
        }
      };
      turn(startedAt);
    });
    return () => cancelAnimationFrame(frame);
  }, [target.cents]);

  return viewCents;
}

/**
 * The helix, from the side: its strand, a column for each pitch class, and
 * the notes, back half first and front half over it, each dimmer and smaller
 * toward the back, fading out above and below its reach.
 */
function Helix({
  notes,
  viewCents,
  front,
  playingId,
  onChoose,
}: {
  notes: HelixNote[];
  viewCents: number;
  front: HelixNote;
  playingId: string | null;
  onChoose: (note: HelixNote) => void;
}) {
  const fadeId = `pitch-helix-fade-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const reach = REACH * CENTS_PER_OCTAVE;

  // The strand: short steps up the helix, split where it passes behind and comes back to the front,
  // and into short lengths, each as thick as perspective makes it there.
  // It ends at the lowest and highest notes in hearing, as there's nothing past them.
  const strands: { points: string; isBack: boolean; scale: number; steps: number }[] = [];
  const lowest = Math.max(viewCents - reach - OVERDRAW, notes[0].cents);
  const highest = Math.min(viewCents + reach + OVERDRAW, notes.at(-1)!.cents);
  for (let cents = lowest; cents <= highest + 5; cents += 10) {
    const at = place(Math.min(cents, highest), viewCents);
    const isBack = at.depth < 0;
    const point = `${at.x.toFixed(1)},${at.y.toFixed(1)}`;
    const last = strands.at(-1);
    if (last?.isBack === isBack && last.steps < STEPS_PER_LENGTH) {
      last.points += ` ${point}`;
      last.steps++;
    } else {
      // Joined to the last point, so the strand has no gaps.
      const points = last ? `${last.points.split(' ').at(-1)} ${point}` : point;
      strands.push({ points, isBack, scale: at.scale, steps: 1 });
    }
  }

  // A column for each pitch class, from its lowest note to its highest, cut off past the view:
  // where it is around the helix now. In perspective, the columns lean toward one point below.
  const columns = [...new Set(notes.map((each) => each.pitchClass))].map((pitchClass) => {
    const its = notes.filter((each) => each.pitchClass === pitchClass);
    const within = (cents: number) =>
      Math.min(Math.max(cents, viewCents - reach - OVERDRAW), viewCents + reach + OVERDRAW);
    const bottom = place(its[0].cents, viewCents, within(its[0].cents));
    const top = place(its[0].cents, viewCents, within(its.at(-1)!.cents));
    return { key: pitchClass, color: its[0].color.css, depth: bottom.depth, top, bottom };
  });

  // The notes in reach, back to front, so the front ones are drawn over the others.
  const shown = notes
    .filter((each) => Math.abs(each.cents - viewCents) < reach + OVERDRAW)
    .map((each) => ({ note: each, ...place(each.cents, viewCents) }))
    .sort((a, b) => a.depth - b.depth);

  const strand = (isBack: boolean) =>
    strands
      .filter((each) => each.isBack === isBack)
      .map((each, i) => (
        <polyline
          key={i}
          className={`pitch-helix-strand${isBack ? ' is-back' : ''}`}
          points={each.points}
          strokeWidth={(2 * each.scale).toFixed(2)}
        />
      ));
  const column = (isBack: boolean) =>
    columns
      .filter((each) => each.depth < 0 === isBack)
      .map((each) => (
        <line
          key={each.key}
          className="pitch-helix-column"
          x1={each.bottom.x}
          x2={each.top.x}
          y1={each.bottom.y}
          y2={each.top.y}
          stroke={each.color}
          opacity={0.15 + 0.35 * nearness(each.depth)}
        />
      ));

  return (
    <svg
      className="pitch-helix"
      viewBox={`${-HALF_WIDTH} ${TOP_Y} ${2 * HALF_WIDTH} ${2 * HALF_HEIGHT}`}
      role="img"
      aria-label={`A helix of the scale's notes, one turn per octave, with ${front.label} at the front: every note of a pitch class is in one column, an octave above the one below it.`}
    >
      <defs>
        {/* Fading out toward the top and bottom, past an octave from the front. */}
        <linearGradient id={`${fadeId}-gradient`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.2" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.8" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={fadeId} maskContentUnits="userSpaceOnUse">
          <rect
            x={-HALF_WIDTH}
            y={TOP_Y}
            width={2 * HALF_WIDTH}
            height={2 * HALF_HEIGHT}
            fill={`url(#${fadeId}-gradient)`}
          />
        </mask>
      </defs>

      <g mask={`url(#${fadeId})`}>
        {column(true)}
        {strand(true)}
        {shown.filter((each) => each.depth < 0).map((each) => noteMark(each))}
        {column(false)}
        {strand(false)}
        {shown.filter((each) => each.depth >= 0).map((each) => noteMark(each))}
      </g>
    </svg>
  );

  function noteMark({ note: each, x, y, depth, scale }: { note: HelixNote } & Placed) {
    // Smaller by perspective the farther away it is, and fainter toward the back.
    const near = nearness(depth);
    const radius = MARK_RADIUS * scale;
    const isFront = each.id === front.id;

    return (
      <g
        key={each.id}
        className={`pitch-helix-note${isFront ? ' is-front' : ''}`}
        opacity={0.3 + 0.7 * near}
        onClick={() => onChoose(each)}
      >
        <NoteLetterTitle name={each.label} />
        {playingId === each.id && <circle className="note-pulse" cx={x} cy={y} r={radius} stroke={each.color.css} />}
        {isFront && (
          <circle className="pitch-helix-front-ring" cx={x} cy={y} r={radius + 4 * scale} stroke={each.color.css} />
        )}
        <circle cx={x} cy={y} r={radius} fill={each.color.css} />
        <NoteLabel
          name={each.label}
          className="pitch-helix-label"
          x={x}
          y={y}
          fill={each.color.text}
          style={{ fontSize: `${(radius * 0.85).toFixed(1)}px` }}
        />
      </g>
    );
  }
}

/** From 0 at the very back to 1 at the very front. */
function nearness(depth: number): number {
  return (depth + 1) / 2;
}

/** A note as its colored circle, with its name in it, as on the note stepper. */
export function NoteDot({
  note,
  isCurrent = false,
}: {
  note: Pick<HelixNote, 'label' | 'pitchClass' | 'color'>;
  isCurrent?: boolean;
}) {
  return (
    <span
      className={`note-dot${isCurrent ? ' is-current' : ''}`}
      style={{ background: note.color.css, color: note.color.text, '--note-color': note.color.css } as CSSProperties}
    >
      {/* As math, the octave a subscript, below octave 0 too (which MathText's note names don't take). */}
      <MathExpression expression={`${noteToLatex(note.pitchClass)}_{${note.label.slice(note.pitchClass.length)}}`} />
    </span>
  );
}
