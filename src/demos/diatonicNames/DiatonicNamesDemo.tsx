/**
 * How the diatonic notes get their letter names (see model.ts), on the octave
 * circle: α alone; the six notes after it sliding in by fifths; the letters
 * A to G from α, a hypothetical scheme; then the real one, the letters
 * floating two notes up to their homes while the notes stay where they are.
 */

import { useState } from 'react';

import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { StepControls } from '../StepControls';
import { useEased } from '../useEased';
import { useGrowingFifths } from '../useGrowingFifths';
import { useNotePlayer } from '../useNotePlayer';
import { OctaveCircle, type CircleNote } from '../views/OctaveCircle';
import {
  captionsFromParams,
  GROW_STEP,
  HYPOTHETICAL_STEP,
  letterPlaces,
  namedNotes,
  NOTES,
  REAL_A,
  REAL_STEP,
  STEP_COUNT,
} from './model';

import '../demo.css';
import './diatonicNames.css';

/** How long each new note takes to slide a fifth: quicker than in the scale generator, as it's familiar by now. */
const SLIDE_MS = 450;

/** How long the letters take to float to their real notes. */
const FLOAT_MS = 1400;

export function DiatonicNamesDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [captions] = useState(() => captionsFromParams(params));
  const { tone, playing, error, play } = useNotePlayer();

  const [step, setStep] = useState(0);

  // The six notes after α, sliding in a fifth at a time (see useGrowingFifths).
  const growing = useGrowingFifths({ notes: NOTES, startCount: 1, slideMs: SLIDE_MS, onLand: playNote });

  // How far the letters have floated, from the hypothetical scheme (0) to the real one (1).
  const floated = useEased(step === REAL_STEP ? 1 : 0, FLOAT_MS);

  function playNote(note: CircleNote) {
    void play(tone.baseFrequency * 2 ** (note.cents / 1200), { id: note.id, text: `Playing ${note.label}` });
  }

  /**
   * Into the second step from the first, the six notes slide in one after
   * another, each sounding as it lands, after α sounds. Any other way, the
   * notes are simply there.
   */
  function goToStep(next: number) {
    setStep(next);
    if (next === GROW_STEP && step < GROW_STEP) {
      growing.grow(1, NOTES.length);
    } else {
      growing.show(next === 0 ? 1 : NOTES.length);
    }
  }

  // The letters, from the third step on, wherever they've floated to.
  const names =
    step >= HYPOTHETICAL_STEP
      ? letterPlaces(floated).map(({ letter, cents }) => ({ key: letter, text: letter, cents }))
      : [];

  return (
    <div className="demo diatonic-names-demo">
      <DemoHeader title={title} />

      <StepControls step={step} stepCount={STEP_COUNT} caption={captions[step]} onStep={goToStep} />

      <DemoError error={error} />

      <div className="diatonic-names-circle">
        <OctaveCircle
          notes={growing.shown}
          showGaps={false}
          movingId={growing.movingId}
          move={growing.move}
          extents={[NOTES]}
          names={names}
          nameRows={1}
          playingId={playing?.id}
          onActivate={playNote}
          label={labelFor(step)}
        />
      </div>
    </div>
  );
}

/** What the circle shows at each step, for screen readers. */
function labelFor(step: number): string {
  const naming = (aNote: string) =>
    namedNotes(aNote)
      .map(({ letter, note }) => `${note.label} is ${letter}`)
      .join(', ');

  switch (step) {
    case 0:
      return 'Octave circle with α alone, at the top.';
    case GROW_STEP:
      return 'Octave circle with the seven notes of the diatonic scale, each a fifth above the last, folded into one octave.';
    case HYPOTHETICAL_STEP:
      return `The diatonic scale on the octave circle, named A to G in order of pitch from α: ${naming(NOTES[0].label)}.`;
    default:
      return `The diatonic scale on the octave circle, with its real names, A to G from ${REAL_A}: ${naming(REAL_A)}.`;
  }
}
