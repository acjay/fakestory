/**
 * The enharmonic chromatic scale: the twelve notes the sharps fill out (the
 * seven diatonic notes and F♯ to A♯, fifths up from B), on the octave circle,
 * with each sharp also named by the flat that stands in for it: F♯/G♭ above
 * θ, C♯/D♭ above ι, and so on. A button plays the scale, from F.
 */

import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { useNotePlayer } from '../useNotePlayer';
import { useTimers } from '../useTimers';
import { OctaveCircle, type CircleNote } from '../views/OctaveCircle';
import { fifthsNotes, letterName } from './model';

import '../demo.css';
import '../diatonicNames/diatonicNames.css';
import './twoChromaticScales.css';

/** The seven diatonic notes and the five sharps, fifths up from α (F). */
const NOTES = fifthsNotes([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);

/** The diatonic notes have seven fifths' places; past them, the notes are sharps. */
const FIRST_SHARP = 7;

/** The time between notes when playing the scale. */
const SCALE_NOTE_MS = 400;

/**
 * A note's name: its letter, and for a sharp, the flat it's also named,
 * twelve fifths back (e.g. F♯/G♭).
 */
export function enharmonicName(fifths: number): string {
  return fifths < FIRST_SHARP ? letterName(fifths) : `${letterName(fifths)}/${letterName(fifths - 12)}`;
}

export function EnharmonicChromaticDemo({ title }: { title: string }) {
  const { tone, playing, error, play } = useNotePlayer();
  const sequence = useTimers();

  const byPitch = [...NOTES].sort((a, b) => a.cents - b.cents);
  const nameOf = (note: CircleNote) => enharmonicName(NOTES.find((each) => each.id === note.id)?.fifths ?? 0);
  const names = NOTES.map((note) => ({ key: note.id, text: enharmonicName(note.fifths), cents: note.cents }));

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

  return (
    <div className="demo diatonic-names-demo two-chromatic-scales-demo">
      <DemoHeader title={title} />

      <div className="demo-toolbar two-chromatic-scales-toolbar">
        <button type="button" onClick={playScale}>
          ▶ Play the scale
        </button>
      </div>

      <DemoError error={error} />

      <div className="diatonic-names-circle">
        <OctaveCircle
          notes={NOTES}
          showGaps={false}
          names={names}
          nameRows={1}
          wideNames
          playingId={playing?.id}
          onActivate={(note) => playNote(note)}
          label={`Octave circle with 12 notes: ${byPitch
            .map((note) => `${note.label} is ${enharmonicName(note.fifths).replace('/', ' or ')}`)
            .join(', ')}.`}
        />
      </div>
    </div>
  );
}
