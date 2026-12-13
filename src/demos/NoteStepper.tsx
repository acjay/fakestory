/**
 * A stepper through notes: the note chosen now, in the middle, larger and
 * ringed, between buttons for the notes either side of it. Each note is
 * drawn as its colored circle, as on the octave circle and number line, so
 * the control reads as part of the same picture.
 */

import { useId, type CSSProperties } from 'react';

import type { PitchColor } from '../music/colors';
import { MathText } from './MathText';
import { Chevron } from './Chevron';

export type StepperNote = { label: string; color: PitchColor };

export function NoteStepper({
  label,
  previous,
  current,
  next,
  onStep,
  describe = (note) => note.label,
}: {
  /** What the stepper chooses, e.g. "Diatonic scale starting note". */
  label: string;

  previous: StepperNote;
  current: StepperNote;
  next: StepperNote;

  /** Step back (-1) or on (1). */
  onStep: (direction: -1 | 1) => void;

  /** What choosing a note does, for its button's screen-reader label, e.g. "Start on γ". */
  describe?: (note: StepperNote) => string;
}) {
  const labelId = useId();

  return (
    <div className="note-stepper" role="group" aria-labelledby={labelId}>
      <span id={labelId} className="note-stepper-label">
        {label}
      </span>
      <div className="note-stepper-track">
        <button type="button" className="note-stepper-shift" aria-label={describe(previous)} onClick={() => onStep(-1)}>
          <Chevron direction="left" />
          <NoteDot note={previous} />
        </button>
        <output className="note-stepper-current" aria-live="polite">
          <NoteDot note={current} isCurrent />
        </output>
        <button type="button" className="note-stepper-shift" aria-label={describe(next)} onClick={() => onStep(1)}>
          <NoteDot note={next} />
          <Chevron direction="right" />
        </button>
      </div>
    </div>
  );
}

/** A note as its colored circle, with its name in it. */
function NoteDot({ note, isCurrent = false }: { note: StepperNote; isCurrent?: boolean }) {
  return (
    <span
      className={`note-dot${isCurrent ? ' is-current' : ''}`}
      style={{ background: note.color.css, color: note.color.text, '--note-color': note.color.css } as CSSProperties}
    >
      <MathText text={note.label} />
    </span>
  );
}
