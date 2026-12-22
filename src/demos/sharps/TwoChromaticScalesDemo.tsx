/**
 * Two chromatic scales: the seven diatonic notes on the octave circle, named,
 * with a switch to fill them out to 12 either way: with the five sharps (F♯
 * to A♯, fifths up from B) or the five flats (B♭ to G♭, fifths down from F).
 * Flipping between them shows the two 12-note scales aren't quite the same:
 * each flat sits a little below the sharp it stands in for, e.g. G♭ 24 cents
 * below F♯. A button plays the scale on the circle, from F.
 */

import { useState } from 'react';

import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { useNotePlayer } from '../useNotePlayer';
import { useTimers } from '../useTimers';
import { OctaveCircle, type CircleNote } from '../views/OctaveCircle';
import { fifthsNotes, letterName } from './model';

import '../demo.css';
import '../diatonicNames/diatonicNames.css';
import './twoChromaticScales.css';

export type Extension = 'flats' | 'diatonic' | 'sharps';

/** The notes for each choice: the seven diatonic notes, and the five sharps or flats. */
const DIATONIC = fifthsNotes([0, 1, 2, 3, 4, 5, 6]);
const NOTES: Record<Extension, ReturnType<typeof fifthsNotes>> = {
  flats: [...DIATONIC, ...fifthsNotes([-1, -2, -3, -4, -5])],
  diatonic: DIATONIC,
  sharps: [...DIATONIC, ...fifthsNotes([7, 8, 9, 10, 11])],
};

/** The choices, left to right: flats below the diatonic notes' fifths, sharps above. */
const CHOICES: { value: Extension; label: string }[] = [
  { value: 'flats', label: '♭ Flats' },
  { value: 'diatonic', label: 'Diatonic' },
  { value: 'sharps', label: 'Sharps ♯' },
];

/** The time between notes when playing the scale. */
const SCALE_NOTE_MS = 400;

/** `?show=sharps` or `?show=flats` to start with 12 notes; otherwise the seven diatonic ones. */
export function extensionFromParams(params: URLSearchParams): Extension {
  const value = params.get('show');
  return value === 'sharps' || value === 'flats' ? value : 'diatonic';
}

export function TwoChromaticScalesDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [extension, setExtension] = useState(() => extensionFromParams(params));
  const { tone, playing, error, play } = useNotePlayer();
  const sequence = useTimers();

  const notes = NOTES[extension];
  const byPitch = [...notes].sort((a, b) => a.cents - b.cents);
  const nameOf = (note: CircleNote) => letterName(notes.find((each) => each.id === note.id)?.fifths ?? 0);
  const names = notes.map((note) => ({ key: note.id, text: letterName(note.fifths), cents: note.cents }));

  function playNote(note: CircleNote, cents = note.cents) {
    void play(tone.baseFrequency * 2 ** (cents / 1200), { id: note.id, text: `Playing ${nameOf(note)}` });
  }

  /** Every note in order of pitch, from F up to the F above. */
  function playScale() {
    sequence.clear();
    [...byPitch, byPitch[0]].forEach((note, index) =>
      sequence.at(index * SCALE_NOTE_MS, () => playNote(note, index === byPitch.length ? 1200 : note.cents)),
    );
  }

  function choose(next: Extension) {
    sequence.clear();
    setExtension(next);
  }

  return (
    <div className="demo diatonic-names-demo two-chromatic-scales-demo">
      <DemoHeader title={title} />

      <div className="demo-toolbar two-chromatic-scales-toolbar">
        <div
          className="demo-segmented demo-segmented-compact"
          role="group"
          aria-label="Notes beyond the diatonic scale"
        >
          {CHOICES.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={extension === value} onClick={() => choose(value)}>
              {label}
            </button>
          ))}
        </div>
        <button type="button" onClick={playScale}>
          ▶ Play the scale
        </button>
      </div>

      <DemoError error={error} />

      <div className="diatonic-names-circle">
        <OctaveCircle
          notes={notes}
          showGaps={false}
          extents={Object.values(NOTES)}
          names={names}
          nameRows={1}
          playingId={playing?.id}
          onActivate={(note) => playNote(note)}
          label={`Octave circle with ${notes.length} notes: ${byPitch
            .map((note) => `${note.label} is ${letterName(note.fifths)}`)
            .join(', ')}.`}
        />
      </div>
    </div>
  );
}
