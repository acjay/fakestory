/**
 * A change in perspective: our diatonic scale, first as the story built it,
 * then as steps. Step 1 shows the Greek-letter notes on the number line, each
 * gap measured in cents. Step 2 numbers the notes 1 to 8, labels each gap a
 * whole step or a half step, and lets the number line fade away, so the
 * notes stand on their own.
 */

import { useRef, useState } from 'react';

import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { StepControls } from '../StepControls';
import { useNotePlayer } from '../useNotePlayer';
import { NumberLine, type LineMark } from '../views/NumberLine';
import { captionsFromParams, centsGaps, SCALE, stepGaps, type ScaleNote } from './model';

import '../demo.css';

/** The time between notes when playing the scale. */
const NOTE_MS = 450;

export function PerspectiveDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [captions] = useState(() => captionsFromParams(params));
  const [step, setStep] = useState(0);
  const { tone, playing, error, play } = useNotePlayer();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const asSteps = step === 1;

  // The same notes, in the same places, named for this step's view.
  const marks: LineMark[] = SCALE.map((note) => ({
    id: note.name,
    label: asSteps ? note.number : note.name,
    position: note.cents,
    value: `${Math.round(note.cents)}¢`,
    color: note.color,
  }));
  const labelOf = (note: ScaleNote) => (asSteps ? note.number : note.name);

  function playNote(note: ScaleNote) {
    void play(tone.baseFrequency * 2 ** (note.cents / 1200), { id: note.name, text: `Playing ${labelOf(note)}` });
  }

  function playScale() {
    timers.current.splice(0).forEach(clearTimeout);
    SCALE.forEach((note, index) => {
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

      <StepControls step={step} stepCount={2} caption={captions[step]} onStep={setStep} />

      <NumberLine
        marks={marks}
        domain={[0, 1200]}
        allPositions={SCALE.map((note) => note.cents)}
        gaps={asSteps ? stepGaps() : centsGaps()}
        bare={asSteps}
        playingId={playing?.id ?? null}
        onActivate={(mark) => playNote(SCALE.find((note) => note.name === mark.id)!)}
        label={
          asSteps
            ? 'The diatonic scale as steps: notes 1 to 8, with whole, whole, whole, half, whole, whole and half steps between them.'
            : 'The diatonic scale from α1 to α2 on the number line, by cents, with the gap between each note and the next.'
        }
      />

      <div className="demo-toolbar">
        <button type="button" className="demo-primary" onClick={playScale}>
          ▶ Play the scale
        </button>
        <p className="demo-status" role="status">
          {playing?.text ?? ''}
        </p>
      </div>

      <DemoError error={error} />
    </div>
  );
}
