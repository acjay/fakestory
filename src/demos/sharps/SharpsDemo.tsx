/**
 * Adding the sharps, and the sharps beyond 12 notes (see model.ts): the notes
 * on the octave circle with their letter names outside it. Each step adds
 * notes a fifth at a time, as in the scale generator, each named as it
 * lands. Stepping back simply takes them away.
 */

import { useRef, useState } from 'react';

import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { StepControls } from '../StepControls';
import { FIFTH_CENTS, useGrowingFifths } from '../useGrowingFifths';
import { useNotePlayer } from '../useNotePlayer';
import { OctaveCircle, type CircleNote } from '../views/OctaveCircle';
import { ADDING_SHARPS, captionsFromParams, NOTES, sharpName, SHARPS_BEYOND_12, type SharpsPlan } from './model';

import '../demo.css';
import '../diatonicNames/diatonicNames.css';

/** How long a new note takes to slide a fifth: slower for one note on its own, which is the point of its step. */
const SLIDE_MS = 800;
const QUICK_SLIDE_MS = 450;

export function AddingSharpsDemo(props: { params: URLSearchParams; title: string }) {
  return <SharpsDemo {...props} plan={ADDING_SHARPS} />;
}

export function SharpsBeyond12Demo(props: { params: URLSearchParams; title: string }) {
  return <SharpsDemo {...props} plan={SHARPS_BEYOND_12} />;
}

function SharpsDemo({ params, title, plan }: { params: URLSearchParams; title: string; plan: SharpsPlan }) {
  const [captions] = useState(() => captionsFromParams(params, plan));
  const { tone, playing, error, play } = useNotePlayer();
  const [step, setStep] = useState(0);

  const notes = NOTES.slice(0, plan.counts.at(-1));
  // A note added on its own sounds a real fifth from the note it grew from,
  // not back in the home octave, so the step is heard as one fifth.
  const single = useRef<{ id: string; cents: number } | null>(null);
  const growing = useGrowingFifths({
    notes,
    startCount: plan.counts[0],
    slideMs: SLIDE_MS,
    onLand: (note) => playNote(note, single.current?.id === note.id ? single.current.cents : note.cents),
  });

  // A note's name, by its place in the fifths (clicked notes may be copies, so by id).
  const nameOf = (note: CircleNote) => sharpName(notes.findIndex((each) => each.id === note.id));

  function playNote(note: CircleNote, cents = note.cents) {
    void play(tone.baseFrequency * 2 ** (cents / 1200), {
      id: note.id,
      text: `Playing ${nameOf(note)}`,
    });
  }

  /** Forward a step, the new notes slide in one after another; back, they're simply gone. */
  function goToStep(next: number) {
    const [from, to] = [plan.counts[step], plan.counts[next]];
    setStep(next);
    single.current =
      next > step && to - from === 1 ? { id: notes[from].id, cents: notes[from - 1].cents + FIFTH_CENTS } : null;
    if (next > step) {
      growing.grow(from, to, to - from === 1 ? SLIDE_MS : QUICK_SLIDE_MS);
    } else {
      growing.show(to);
    }
  }

  // The names of the notes that have landed.
  const names = notes
    .slice(0, growing.landed)
    .map((note, index) => ({ key: note.id, text: sharpName(index), cents: note.cents }));

  // Two rows of names once notes come a comma apart, past 12.
  const nameRows = plan.counts.at(-1)! > 12 ? 2 : 1;

  return (
    <div className="demo diatonic-names-demo">
      <DemoHeader title={title} />

      <StepControls step={step} stepCount={plan.counts.length} caption={captions[step]} onStep={goToStep} />

      <DemoError error={error} />

      <div className="diatonic-names-circle">
        <OctaveCircle
          notes={growing.shown}
          showGaps={false}
          movingId={growing.movingId}
          move={growing.move}
          extents={plan.counts.map((count) => notes.slice(0, count))}
          names={names}
          nameRows={nameRows}
          playingId={playing?.id}
          onActivate={(note) => playNote(note)}
          label={`Octave circle with ${growing.count} notes, each a fifth above the last: ${notes
            .slice(0, growing.count)
            .map((note, index) => `${note.label} is ${sharpName(index)}`)
            .join(', ')}.`}
        />
      </div>
    </div>
  );
}
