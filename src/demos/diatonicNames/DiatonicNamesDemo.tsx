/**
 * How the diatonic notes get their letter names (see model.ts), on the octave
 * circle: α alone; the six notes after it sliding in by fifths; the letters
 * A to G from α, a hypothetical scheme; then the real one, the letters
 * floating two notes up to their homes while the notes stay where they are.
 */

import { useState } from 'react';

import { ratioToCents } from '../../music/pitch';
import { PERFECT_FIFTH } from '../../music/pitchClasses';
import { prefersReducedMotion } from '../../motion';
import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { StepControls } from '../StepControls';
import { useEased } from '../useEased';
import { useNotePlayer } from '../useNotePlayer';
import { useSlide } from '../useSlide';
import { useTimers } from '../useTimers';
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

/** A perfect fifth, about 702 cents: how far each new note slides. */
const FIFTH_CENTS = ratioToCents(PERFECT_FIFTH);

/** How long each new note takes to slide a fifth: quicker than in the scale generator, as it's familiar by now. */
const SLIDE_MS = 450;

/** How long the letters take to float to their real notes. */
const FLOAT_MS = 1400;

export function DiatonicNamesDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [captions] = useState(() => captionsFromParams(params));
  const { tone, playing, error, play } = useNotePlayer();

  const [step, setStep] = useState(0);

  // How many notes are on the circle, and while they're being added, which
  // addition it is (restarting the slide) and whether it's still going.
  const [grown, setGrown] = useState(1);
  const [growth, setGrowth] = useState(0);
  const [isGrowing, setIsGrowing] = useState(false);
  const progress = useSlide(growth, growth > 0, SLIDE_MS);
  const landings = useTimers();

  // How far the letters have floated, from the hypothetical scheme (0) to the real one (1).
  const floated = useEased(step === REAL_STEP ? 1 : 0, FLOAT_MS);

  function playNote(note: CircleNote) {
    void play(tone.baseFrequency * 2 ** (note.cents / 1200), { id: note.id, text: `Playing ${note.label}` });
  }

  /**
   * Into the second step from the first, the six notes slide in one after
   * another, a fifth each, each sounding as it lands; α sounds at once, from
   * the click, so browsers allow the sound. Any other way, the notes are
   * simply there.
   */
  function goToStep(next: number) {
    landings.clear();
    setStep(next);

    if (next === GROW_STEP && step < GROW_STEP && !prefersReducedMotion()) {
      setGrown(2);
      setGrowth((count) => count + 1);
      setIsGrowing(true);
      playNote(NOTES[0]);

      for (let added = 2; added <= NOTES.length; added++) {
        landings.at((added - 1) * SLIDE_MS, () => {
          playNote(NOTES[added - 1]);
          if (added < NOTES.length) {
            setGrown(added + 1);
            setGrowth((count) => count + 1);
          } else {
            setIsGrowing(false);
          }
        });
      }
      return;
    }

    setIsGrowing(false);
    setGrown(next === 0 ? 1 : NOTES.length);
  }

  // The newest note, sliding a fifth clockwise from the one before, with an
  // arc behind it counting up to +702¢.
  const newest = isGrowing ? NOTES[grown - 1] : null;
  const previous = newest ? NOTES[grown - 2] : null;
  const sliding = newest !== null && progress < 1;
  const slidCents = previous ? previous.cents + FIFTH_CENTS * progress : 0;

  const notes = NOTES.slice(0, grown).map((note) =>
    sliding && note === newest ? { ...note, cents: slidCents } : note,
  );
  const move =
    previous && newest
      ? { from: previous.cents, to: slidCents, label: `+${Math.round(FIFTH_CENTS * progress)}¢` }
      : null;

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
          notes={notes}
          showGaps={false}
          movingId={sliding ? newest?.id : null}
          move={move}
          extents={[NOTES]}
          names={names}
          hasNames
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
