/**
 * From the number line to the octave circle (see model.ts): α, β and γ over
 * three octaves, on the number line, then wound up into the pitch helix, then
 * flattened into the octave circle, each step one smooth change of shape.
 *
 * Up and down step through the notes in every step, playing each. On the
 * helix, the helix turns to bring the note to the front first, then plays
 * it; on the line and the circle, it's ringed where it is, and plays at once.
 */

import { useMemo, useRef, useState } from 'react';

import { formatFrequency } from '../../music/dynamicNumbers';
import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { NoteDot } from '../pitchHelix/PitchHelixDemo';
import { StepControls } from '../StepControls';
import { useEased } from '../useEased';
import { useNotePlayer } from '../useNotePlayer';
import { NoteLabel, NoteLetterTitle } from '../views/NoteLabel';
import {
  captionsFromParams,
  circleTurn,
  HIGHEST_CENTS,
  LINE_LENGTH,
  LOWEST_CENTS,
  morphNotes,
  place,
  shapeAt,
  STEP_COUNT,
  type MorphNote,
  type Placed,
  type Shape,
} from './model';

import '../demo.css';
import '../pitchHelix/pitchHelix.css';
import './lineToCircle.css';

/** How long a change of shape takes, from one step to the next. */
const STEP_MS = 1600;

/** How long the helix takes to turn from one note to the next. */
const TURN_MS = 450;

/** The helix step, the only one the helix turns in for a note. */
const HELIX_STEP = 1;
const CIRCLE_STEP = 2;

/** The notes' marks, at the helix's middle: smaller farther away. */
const MARK_RADIUS = 14;

/** The view: wide enough for the number line, tall enough for the helix, in perspective. */
const HALF_WIDTH = LINE_LENGTH / 2 + MARK_RADIUS + 12;
const HALF_HEIGHT = 250;

/** How many 10-cent steps of the strand are drawn at one thickness. */
const STEPS_PER_LENGTH = 6;

export function LineToCircleDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [captions] = useState(() => captionsFromParams(params));
  const { tone, playing, error, play } = useNotePlayer();
  const notes = useMemo(() => morphNotes(tone.baseFrequency), [tone.baseFrequency]);

  const [step, setStep] = useState(0);
  const [index, setIndex] = useState(() => notes.findIndex((each) => each.id === 'α1'));
  const chosen = notes[index];
  const below = notes[index - 1];
  const above = notes[index + 1];

  // Which note faces the viewer, by its cents: the chosen note, except on the circle, which
  // turns once to put α at the top and then stays still while the notes are stepped through.
  const [turnTarget, setTurnTarget] = useState(chosen.cents);

  // A note to play once the helix has turned to it.
  const playOnArrival = useRef<MorphNote | null>(null);

  const stage = useEased(step, STEP_MS);
  const turnedTo = useEased(turnTarget, TURN_MS, () => {
    const arrived = playOnArrival.current;
    playOnArrival.current = null;
    if (arrived) {
      playNote(arrived);
    }
  });

  function playNote(each: MorphNote) {
    void play(each.hertz, { id: each.id, text: `Playing ${each.label} (${formatFrequency(each.hertz)} Hz)` });
  }

  function choose(next: MorphNote) {
    setIndex(notes.indexOf(next));

    // On the helix, turn to it, then play it; elsewhere, play it now.
    if (step === HELIX_STEP && next.cents !== turnTarget) {
      playOnArrival.current = next;
      setTurnTarget(next.cents);
    } else {
      playOnArrival.current = null;
      if (step !== CIRCLE_STEP) {
        setTurnTarget(next.cents);
      }
      playNote(next);
    }
  }

  function goToStep(next: number) {
    playOnArrival.current = null;
    setStep(next);
    setTurnTarget(next === CIRCLE_STEP ? circleTurn(turnTarget) : chosen.cents);
  }

  return (
    <div className="demo line-to-circle-demo">
      <DemoHeader title={title} />

      <StepControls step={step} stepCount={STEP_COUNT} caption={captions[step]} onStep={goToStep} />

      <Morph
        notes={notes}
        shape={shapeAt(stage)}
        turnedTo={turnedTo}
        chosen={chosen}
        playingId={playing?.id ?? null}
        label={LABELS[step]}
        onChoose={choose}
      />

      {/* Down, the chosen note, and up. */}
      <div className="pitch-helix-controls">
        <div className="note-stepper-track" role="group" aria-label="Step through the notes">
          <button
            type="button"
            className="note-stepper-shift"
            disabled={!below}
            aria-label={below ? `Down to ${below.label}, ${formatFrequency(below.hertz)} hertz` : 'Lowest note'}
            onClick={() => choose(below)}
          >
            <span aria-hidden="true">↓</span>
            {below && <NoteDot note={below} />}
          </button>
          <output className="pitch-helix-front" aria-live="polite">
            <NoteDot note={chosen} isCurrent />
            <span className="pitch-helix-hertz">{formatFrequency(chosen.hertz)} Hz</span>
          </output>
          <button
            type="button"
            className="note-stepper-shift"
            disabled={!above}
            aria-label={above ? `Up to ${above.label}, ${formatFrequency(above.hertz)} hertz` : 'Highest note'}
            onClick={() => choose(above)}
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

/** Each step's drawing, for screen readers. */
const LABELS = [
  'α, β and γ from α0 to α3 on a number line, lowest on the left.',
  'The number line wound up into a helix, one turn per octave: every octave of α, β and γ lines up in its own column.',
  'The helix flattened into the octave circle, seen from above: each pitch class’s octaves merged into one point, α at the top, then γ, then β, clockwise.',
];

/** The curve, in whatever shape it's in: its strand, a column for each pitch class, and the notes. */
function Morph({
  notes,
  shape,
  turnedTo,
  chosen,
  playingId,
  label,
  onChoose,
}: {
  notes: MorphNote[];
  shape: Shape;
  turnedTo: number;
  chosen: MorphNote;
  playingId: string | null;
  label: string;
  onChoose: (note: MorphNote) => void;
}) {
  const at = (cents: number) => place(cents, turnedTo, shape);

  // The strand: short steps along the curve, split where it passes behind and comes back to the
  // front, and into short lengths, each as thick as perspective makes it there.
  const strands: { points: string; isBack: boolean; scale: number; steps: number }[] = [];
  for (let cents = LOWEST_CENTS; cents <= HIGHEST_CENTS; cents += 10) {
    const point = at(cents);
    const xy = `${point.x.toFixed(1)},${point.y.toFixed(1)}`;
    const last = strands.at(-1);
    if (last?.isBack === point.isBack && last.steps < STEPS_PER_LENGTH) {
      last.points += ` ${xy}`;
      last.steps++;
    } else {
      // Joined to the last point, so the strand has no gaps.
      strands.push({
        points: last ? `${last.points.split(' ').at(-1)} ${xy}` : xy,
        isBack: point.isBack,
        scale: point.scale,
        steps: 1,
      });
    }
  }

  // A column for each pitch class, from its lowest note to its highest: coming in as the line
  // winds up, and shrinking to nothing as the helix flattens.
  const helixness = shape.wind * (1 - shape.flatten);
  const columns = [...new Set(notes.map((each) => each.pitchClass))].map((pitchClass) => {
    const its = notes.filter((each) => each.pitchClass === pitchClass);
    return { key: pitchClass, color: its[0].color.css, bottom: at(its[0].cents), top: at(its.at(-1)!.cents) };
  });

  // The notes, farthest first, so nearer ones are drawn over them; the chosen one last among
  // equals, so it's on top once its octaves merge.
  const shown = notes
    .map((each) => ({ note: each, ...at(each.cents) }))
    .sort((a, b) => a.nearness - b.nearness || Number(a.note === chosen) - Number(b.note === chosen));

  // Named by pitch class alone once the octaves have mostly merged.
  const byPitchClass = shape.flatten > 0.5;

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
    helixness > 0 &&
    columns
      .filter((each) => each.bottom.isBack === isBack)
      .map((each) => (
        <line
          key={each.key}
          className="pitch-helix-column"
          x1={each.bottom.x}
          x2={each.top.x}
          y1={each.bottom.y}
          y2={each.top.y}
          stroke={each.color}
          opacity={helixness * (0.3 + 0.25 * each.bottom.depth)}
        />
      ));

  return (
    <svg
      className="line-to-circle"
      viewBox={`${-HALF_WIDTH} ${-HALF_HEIGHT} ${2 * HALF_WIDTH} ${2 * HALF_HEIGHT}`}
      role="img"
      aria-label={label}
    >
      {column(true)}
      {strand(true)}
      {shown.filter((each) => each.isBack).map(noteMark)}
      {column(false)}
      {strand(false)}
      {shown.filter((each) => !each.isBack).map(noteMark)}
    </svg>
  );

  function noteMark({ note: each, x, y, scale, depth }: { note: MorphNote } & Placed) {
    const radius = MARK_RADIUS * scale;
    const isChosen = each === chosen;
    const name = byPitchClass ? each.pitchClass : each.label;

    // Fainter toward the back of the helix; all clear on the line and the circle.
    const opacity = 1 - helixness * 0.6 * ((1 - depth / Math.max(shape.wind, 0.001)) / 2);

    return (
      <g key={each.id} className="pitch-helix-note" opacity={opacity} onClick={() => onChoose(each)}>
        <NoteLetterTitle name={each.label} />
        {playingId === each.id && <circle className="note-pulse" cx={x} cy={y} r={radius} stroke={each.color.css} />}
        {isChosen && (
          <circle className="pitch-helix-front-ring" cx={x} cy={y} r={radius + 4 * scale} stroke={each.color.css} />
        )}
        <circle cx={x} cy={y} r={radius} fill={each.color.css} />
        <NoteLabel
          name={name}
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
