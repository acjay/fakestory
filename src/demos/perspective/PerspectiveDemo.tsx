/**
 * A change in perspective: from one note to a diatonic scale of whole and
 * half steps, in four steps on the number line. Step 1 shows α1. Step 2 adds
 * α2, then the diatonic scale's other notes a fifth at a time (β, γ, δ…),
 * one after another, each gap measured in cents. Step 3 adds the chromatic
 * scale's five more, likewise, in gray and without their cents. Every step
 * after the first plays the diatonic scale.
 * Step 4 numbers the diatonic notes 1 to 8, labels each gap a whole step or
 * a half step, and lets the number line fade away; the gray notes stay, but
 * nameless, as placeholders.
 */

import { useRef, useState } from 'react';

import { formatDistance, type PitchUnits } from '../../music/pitchDistances';
import { usePitchUnits } from '../../pitchUnits';
import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { StepControls } from '../StepControls';
import { useNotePlayer } from '../useNotePlayer';
import { NumberLine, type LineMark } from '../views/NumberLine';
import { captionsFromParams, centsGaps, SCALE, STAGES, stepGaps, type ScaleNote } from './model';

import '../demo.css';

/** The time between notes when playing the scale. */
const NOTE_MS = 450;

/** The time between new notes appearing, one after another. */
const ENTER_STAGGER_MS = 180;

export function PerspectiveDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const units = usePitchUnits();
  const captions = captionsFromParams(params, units);
  const [step, setStep] = useState(0);
  const { tone, playing, error, play } = useNotePlayer();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const stage = STAGES[step];
  const { asSteps } = stage;

  // Every note but α1 fades in when it first appears, one after another
  // with the others added in the same step.
  const enterDelay = (note: ScaleNote) => {
    const order = STAGES.find((each) => each.added.includes(note))?.added.indexOf(note);
    return order === undefined ? undefined : order * ENTER_STAGGER_MS;
  };

  // The diatonic notes are named, then numbered; the chromatic ones are gray, then nameless.
  const isChromatic = (note: ScaleNote) => !SCALE.includes(note);
  const labelOf = (note: ScaleNote) => (!asSteps ? note.name : isChromatic(note) ? '' : note.number);

  const marks: LineMark[] = stage.notes.map((note) => ({
    id: note.name,
    label: labelOf(note),
    position: note.cents,
    // The chromatic notes without their cents: the diatonic scale's are what matter here.
    value: isChromatic(note) ? '' : formatDistance(note.cents, units),
    color: note.color,
    isFaded: isChromatic(note),
    enterDelay: enterDelay(note),
  }));

  // The arcs between the diatonic notes, once they're all in.
  const showsGaps = step > 0;

  function playNote(note: ScaleNote) {
    const text = labelOf(note) ? `Playing ${labelOf(note)}` : 'Playing';
    void play(tone.baseFrequency * 2 ** (note.cents / 1200), { id: note.name, text });
  }

  function playNotes() {
    // α1 alone at first, then the diatonic scale, even once the chromatic notes are in.
    const notes = step === 0 ? stage.notes : SCALE;

    timers.current.splice(0).forEach(clearTimeout);
    notes.forEach((note, index) => {
      // The first note right away, from the click, so browsers allow the sound.
      if (index === 0) {
        playNote(note);
      } else {
        timers.current.push(setTimeout(() => playNote(note), index * NOTE_MS));
      }
    });
  }

  return (
    <div className="demo perspective-demo">
      <DemoHeader title={title} />

      <StepControls step={step} stepCount={STAGES.length} caption={captions[step]} onStep={setStep} />

      <NumberLine
        marks={marks}
        domain={[0, 1200]}
        allPositions={STAGES.at(-1)!.notes.map((note) => note.cents)}
        gaps={showsGaps ? (asSteps ? stepGaps() : centsGaps(SCALE, units)) : undefined}
        gapIds={showsGaps ? SCALE.map((note) => note.name) : undefined}
        gapsEnterDelay={STAGES[1].added.length * ENTER_STAGGER_MS}
        reserveMoveSpace
        bare={asSteps}
        playingId={playing?.id ?? null}
        onActivate={(mark) => playNote(stage.notes.find((note) => note.name === mark.id)!)}
        label={lineLabels(units)[step]}
      />

      <div className="demo-toolbar">
        <button type="button" className="demo-primary" onClick={playNotes}>
          {step === 0 ? '▶ Play α1' : '▶ Play the diatonic scale'}
        </button>
        <p className="demo-status" role="status">
          {playing?.text ?? ''}
        </p>
      </div>

      <DemoError error={error} />
    </div>
  );
}

/** Each step's number line, for screen readers. */
const lineLabels = (units: PitchUnits) => [
  `α1 alone on the number line, at 0 ${units}.`,
  `The diatonic scale from α1 to α2 on the number line, by ${units}, with the gap between each note and the next.`,
  'The chromatic scale from α1 to α2 on the number line: the diatonic notes in color, with the gaps between them, and five more in gray.',
  'The diatonic scale as steps: notes 1 to 8, with whole, whole, whole, half, whole, whole and half steps between them, and a nameless note within each whole step.',
];
