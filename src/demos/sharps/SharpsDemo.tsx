/**
 * Adding the sharps, the sharps beyond 12 notes, and adding the flats (see
 * model.ts): the notes on the octave circle with their letter names outside
 * it. Each step adds notes a fifth at a time, up or down, as in the scale
 * generator, each named as it lands (or at a later step, if the plan says).
 * Stepping back simply takes them away.
 */

import { useRef, useState } from 'react';

import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { StepControls } from '../StepControls';
import { FIFTH_CENTS, useGrowingFifths } from '../useGrowingFifths';
import { useNotePlayer } from '../useNotePlayer';
import { OctaveCircle, type CircleNote } from '../views/OctaveCircle';
import {
  ADDING_FLATS,
  ADDING_SHARPS,
  captionsFromParams,
  letterName,
  SHARPS_BEYOND_12,
  sourceIn,
  type FifthsPlan,
} from './model';

import '../demo.css';
import '../diatonicNames/diatonicNames.css';

/** How long a new note takes to slide a fifth: slower for one note on its own, which is the point of its step. */
const SLIDE_MS = 800;
const QUICK_SLIDE_MS = 450;

type Props = { params: URLSearchParams; title: string };

export const AddingSharpsDemo = (props: Props) => <FifthsNamesDemo {...props} plan={ADDING_SHARPS} />;
export const SharpsBeyond12Demo = (props: Props) => <FifthsNamesDemo {...props} plan={SHARPS_BEYOND_12} />;
export const AddingFlatsDemo = (props: Props) => <FifthsNamesDemo {...props} plan={ADDING_FLATS} />;

function FifthsNamesDemo({ params, title, plan }: Props & { plan: FifthsPlan }) {
  const [captions] = useState(() => captionsFromParams(params, plan));
  const { tone, playing, error, play } = useNotePlayer();
  const [step, setStep] = useState(0);

  // A single note grown a fifth down (β⁻ from α, in adding the flats) sounds a real fifth below the
  // note it comes from, not back up in the home octave, so subtracting a fifth sounds like going
  // down. Several at once (the other flats) sound in the home octave, like the rest.
  const downward = useRef<{ id: string; cents: number } | null>(null);

  const { notes } = plan;
  const growing = useGrowingFifths({
    notes,
    startCount: plan.counts[0],
    slideMs: SLIDE_MS,
    onLand: (note) => playNote(note, downward.current?.id === note.id ? downward.current.cents : note.cents),
    sourceOf: (index) => sourceIn(notes, index),
  });

  // A note's name, by its place in the fifths (clicked notes may be copies, so by id).
  const nameOf = (note: CircleNote) => letterName(notes.find((each) => each.id === note.id)?.fifths ?? 0);

  function playNote(note: CircleNote, cents = note.cents) {
    void play(tone.baseFrequency * 2 ** (cents / 1200), { id: note.id, text: `Playing ${nameOf(note)}` });
  }

  /** Forward a step, the new notes slide in one after another; back, they're simply gone. */
  function goToStep(next: number) {
    const [from, to] = [plan.counts[step], plan.counts[next]];
    const source = to - from === 1 ? sourceIn(notes, from) : null;
    downward.current =
      next > step && source?.direction === -1
        ? { id: notes[from].id, cents: notes[source.index].cents - FIFTH_CENTS }
        : null;
    setStep(next);
    if (next > step) {
      growing.grow(from, to, to - from === 1 ? SLIDE_MS : QUICK_SLIDE_MS);
    } else {
      growing.show(to);
    }
  }

  // The names of the notes that have landed, as far as this step names them.
  const namedCount = Math.min(growing.landed, plan.named?.[step] ?? Infinity);
  const named = notes.slice(0, namedCount);
  const names = named.map((note) => ({ key: note.id, text: letterName(note.fifths), cents: note.cents }));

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
          label={`Octave circle with ${growing.count} notes, each a fifth from another: ${notes
            .slice(0, growing.count)
            .map((note, index) => (index < namedCount ? `${note.label} is ${letterName(note.fifths)}` : note.label))
            .join(', ')}.`}
        />
      </div>
    </div>
  );
}
