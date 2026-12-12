/**
 * Spelling the scale: the 12 chromatic notes on the octave circle, named
 * with sharps, and a stepper for the note our diatonic scale starts on. The
 * scale's seven notes are ringed on the circle, the first solid and the
 * rest dashed, the rings sliding round as the start moves (as in "Shifting
 * the diatonic scale", whose stepper and rings this shares), and spelled below it, each
 * letter once, in order going up. Where a name is for a note beyond the 12
 * (E♯, B♯, F𝄪, …), the chromatic note played for it is given too: "E♯
 * (using F)". Above the names, the scale is written on a treble staff, with
 * no key signature and a sharp or double sharp on each note that needs one.
 * See model.ts.
 */

import type { CSSProperties } from 'react';

import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { NoteStepper } from '../NoteStepper';
import { useCircleTurns } from '../scaleGenerator/useCircleTurns';
import { letterName, type FifthsNote } from '../sharps/model';
import { useNotePlayer } from '../useNotePlayer';
import { useTimers } from '../useTimers';
import { OctaveCircle } from '../views/OctaveCircle';
import { CHROMATIC, CHROMATIC_BY_PITCH, spelledScale, staffNotes, startFromParams, type SpelledNote } from './model';
import { TrebleStaff } from './TrebleStaff';

import '../demo.css';
import '../diatonicNames/diatonicNames.css';
import './scaleSpelling.css';

/** The time between notes when playing the scale. */
const SCALE_NOTE_MS = 400;

const NAMES = CHROMATIC.map((note) => ({ key: note.id, text: letterName(note.fifths), cents: note.cents }));

/** A chromatic note as the stepper draws it: its colored circle, with its letter name. */
const stepperNote = (note: FifthsNote) => ({ label: letterName(note.fifths), color: note.color });

export function ScaleSpellingDemo({ params, title }: { params: URLSearchParams; title: string }) {
  // The scale's first note, moving round the still circle, its rings sliding after it (as in
  // "Shifting the diatonic scale": see useCircleTurns). Indexes there are in order of pitch.
  const circle = useCircleTurns({
    aroundOctave: CHROMATIC_BY_PITCH,
    startFrom: () => CHROMATIC_BY_PITCH.indexOf(CHROMATIC[startFromParams(params)]),
    turns: false,
    hasDiatonic: true,
  });
  const { tone, playing, error, play } = useNotePlayer();
  const sequence = useTimers();

  const startNote = CHROMATIC_BY_PITCH[circle.startIndex];
  const scale = spelledScale(startNote.fifths);
  const startName = letterName(startNote.fifths);
  const playingIndex = scale.findIndex((note) => note.played.id === playing?.id);

  /** A note of the scale, at its pitch going up from the start: `octave` puts it an octave higher. */
  function playSpelled(note: SpelledNote, octave = 0) {
    const above = (note.played.cents - startNote.cents + 1200) % 1200;
    const cents = startNote.cents + above + octave * 1200;
    const text = note.standsIn
      ? `Playing ${note.name}, using ${letterName(note.played.fifths)}`
      : `Playing ${note.name}`;
    void play(tone.baseFrequency * 2 ** (cents / 1200), { id: note.played.id, text });
  }

  /** The seven notes going up from the start, then the start an octave up. */
  function playScale() {
    sequence.clear();
    [...scale, scale[0]].forEach((note, index) =>
      sequence.at(index * SCALE_NOTE_MS, () => playSpelled(note, index === scale.length ? 1 : 0)),
    );
  }

  function shift(direction: -1 | 1) {
    sequence.clear();
    circle.shiftStart(direction);
  }

  return (
    <div className="demo diatonic-names-demo scale-spelling-demo">
      <DemoHeader title={title} />

      <div className="demo-toolbar scale-spelling-toolbar">
        <NoteStepper
          label="Starting note"
          previous={stepperNote(circle.noteAt(-1))}
          current={stepperNote(startNote)}
          next={stepperNote(circle.noteAt(1))}
          onStep={shift}
          describe={(note) => `Start on ${note.label}`}
        />
        <button type="button" onClick={playScale}>
          {/* Says which note it starts on, and announces it when that changes. */}▶ Play the scale from{' '}
          <span aria-live="polite">{startName}</span>
        </button>
      </div>

      <DemoError error={error} />

      <div className="diatonic-names-circle">
        <OctaveCircle
          notes={CHROMATIC}
          showGaps={false}
          names={NAMES}
          nameRows={1}
          rings={circle.ringPlaces.map((cents, k) => ({
            key: `degree-${k}`,
            cents,
            color: scale[k].played.color.css,
            isDashed: k > 0,
          }))}
          playingId={playing?.id}
          onActivate={(note) => {
            const spelled = scale.find((each) => each.played.id === note.id);
            if (spelled) {
              playSpelled(spelled);
            } else {
              void play(tone.baseFrequency * 2 ** (note.cents / 1200), { id: note.id, text: `Playing ${note.label}` });
            }
          }}
          label={`Octave circle with the 12 chromatic notes, the scale from ${startName} ringed: ${scale
            .map((note) => letterName(note.played.fifths))
            .join(', ')}.`}
        />
      </div>

      {/* The scale written on a treble staff, each note over its name. */}
      <div className="scale-spelling-score">
        <TrebleStaff
          notes={staffNotes(scale)}
          colors={scale.map((note) => note.played.color.css)}
          playing={playingIndex >= 0 ? playingIndex : undefined}
          label={`The scale from ${startName} on a treble staff, with no key signature: ${scale.map((note) => note.name).join(', ')}.`}
        />
        <ol className="scale-spelling-notes" aria-label={`The scale from ${startName}, spelled`}>
          {scale.map((note, index) => (
            <li
              key={note.name}
              className={index === playingIndex ? 'is-playing' : undefined}
              style={{ '--note-color': note.played.color.css } as CSSProperties}
            >
              <span className="scale-spelling-name">{note.name}</span>
              <span className="scale-spelling-using">
                {note.standsIn && `(using ${letterName(note.played.fifths)})`}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
