/**
 * Spelling the scale: the 12 chromatic notes on the octave circle, named
 * with sharps, and a choice of the note our diatonic scale starts on. The
 * scale's seven notes are ringed on the circle, and spelled below it, each
 * letter once, in order going up. Where a name is for a note beyond the 12
 * (E♯, B♯, F𝄪, …), the chromatic note played for it is given too: "E♯
 * (using F)". See model.ts.
 */

import { useState, type CSSProperties } from 'react';

import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { letterName } from '../sharps/model';
import { useNotePlayer } from '../useNotePlayer';
import { useTimers } from '../useTimers';
import { OctaveCircle } from '../views/OctaveCircle';
import { CHROMATIC, CHROMATIC_BY_PITCH, spelledScale, startFromParams, type SpelledNote } from './model';

import '../demo.css';
import '../diatonicNames/diatonicNames.css';
import './scaleSpelling.css';

/** The time between notes when playing the scale. */
const SCALE_NOTE_MS = 400;

const NAMES = CHROMATIC.map((note) => ({ key: note.id, text: letterName(note.fifths), cents: note.cents }));

export function ScaleSpellingDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [start, setStart] = useState(() => startFromParams(params));
  const { tone, playing, error, play } = useNotePlayer();
  const sequence = useTimers();

  const scale = spelledScale(start);
  const startNote = CHROMATIC[start];
  const startName = letterName(startNote.fifths);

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

  function choose(next: number) {
    sequence.clear();
    setStart(next);
  }

  return (
    <div className="demo diatonic-names-demo scale-spelling-demo">
      <DemoHeader title={title} />

      <div className="demo-toolbar scale-spelling-toolbar">
        <div className="demo-segmented scale-spelling-starts" role="group" aria-label="The note the scale starts on">
          <span className="demo-segmented-label" aria-hidden="true">
            Start on
          </span>
          {CHROMATIC_BY_PITCH.map((note) => {
            const index = CHROMATIC.indexOf(note);
            return (
              <button key={note.id} type="button" aria-pressed={start === index} onClick={() => choose(index)}>
                {letterName(note.fifths)}
              </button>
            );
          })}
        </div>
        <button type="button" onClick={playScale}>
          ▶ Play the scale
        </button>
      </div>

      <DemoError error={error} />

      <div className="diatonic-names-circle">
        <OctaveCircle
          notes={CHROMATIC}
          showGaps={false}
          names={NAMES}
          nameRows={1}
          ringedIds={scale.map((note) => note.played.id)}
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

      <ol className="scale-spelling-notes" aria-label={`The scale from ${startName}, spelled`}>
        {scale.map((note) => (
          <li
            key={note.name}
            className={playing?.id === note.played.id ? 'is-playing' : undefined}
            style={{ '--note-color': note.played.color.css } as CSSProperties}
          >
            <span className="scale-spelling-name">{note.name}</span>
            {note.standsIn && <span className="scale-spelling-using">(using {letterName(note.played.fifths)})</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}
