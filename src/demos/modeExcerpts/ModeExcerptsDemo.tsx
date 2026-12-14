/**
 * The mode excerpts demo: short pieces of real music, each centered on a
 * different note of our diatonic scale, all played on that one scale. The
 * octave circle shows the scale, lights up each note as it sounds, and
 * circles the note the excerpt is centered on, which sounds underneath on
 * each bar's downbeat, so the ear hears it as home.
 *
 * The home note can instead be held as a soft drone, or left out
 * (`home=drone` or `home=off` to begin with; the reader can switch).
 *
 * Excerpts are labeled by that note, with the name of their mode after it,
 * e.g. "β (Ionian)". With `start=β,δ`, only those excerpts are offered.
 */

import { useEffect, useId, useRef, useState } from 'react';

import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { MathText } from '../MathText';
import { useNotePlayer } from '../useNotePlayer';
import { OctaveCircle, type CircleNote } from '../views/OctaveCircle';
import {
  CIRCLE_NOTES,
  excerptsFromParams,
  frequencyOf,
  HOME_NOTES,
  homeNoteFromParams,
  type Excerpt,
  type HomeNote,
} from './model';

import '../demo.css';
import './modeExcerpts.css';

/** How loud the home note is, next to the melody: held, it's quieter still. */
const DRONE_LEVEL = 0.18;
const PULSE_LEVEL = 0.3;

export function ModeExcerptsDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [excerpts] = useState(() => excerptsFromParams(params));
  const { tone, playing, error, play, stop } = useNotePlayer();
  const [homeNote, setHomeNote] = useState<HomeNote>(() => homeNoteFromParams(params));
  const homeNoteId = useId();

  // The excerpt playing, or the last one played: its note stays circled.
  const [chosen, setChosen] = useState<Excerpt | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  function clearTimers() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }

  // Stop the notes to come when the demo goes away.
  useEffect(() => clearTimers, []);

  function playExcerpt(excerpt: Excerpt, home: HomeNote = homeNote) {
    clearTimers();
    stop();
    setChosen(excerpt);
    setIsPlaying(true);

    const secondsPerBeat = 60 / excerpt.beatsPerMinute;
    const text = `Playing the excerpt centered on ${excerpt.start}`;

    // Something to play at a beat. On the first beat, it plays right away, from the
    // click, so browsers allow the sound.
    const at = (beat: number, sound: () => void) => {
      if (beat === 0) {
        sound();
      } else {
        timers.current.push(setTimeout(sound, beat * secondsPerBeat * 1000));
      }
    };

    // The home note, in a part of its own: held for the whole excerpt, or struck on each downbeat.
    const homeFrequency = frequencyOf(excerpt.drone, tone.baseFrequency);
    if (home === 'drone') {
      void play(
        homeFrequency,
        { id: 'home', text },
        { part: 'home', articulation: 'sustain', level: DRONE_LEVEL, duration: excerpt.length * secondsPerBeat + 0.5 },
      );
    } else if (home === 'pulse') {
      const barBeats = (excerpt.downbeats[1] ?? excerpt.length) - excerpt.downbeats[0];
      for (const downbeat of excerpt.downbeats) {
        at(downbeat, () =>
          play(
            homeFrequency,
            { id: 'home', text },
            { part: 'home', level: PULSE_LEVEL, duration: barBeats * secondsPerBeat },
          ),
        );
      }
    }

    // Then the melody, each note at its beat.
    for (const note of excerpt.melody) {
      at(note.beat, () =>
        play(
          frequencyOf(note.name, tone.baseFrequency),
          { id: note.letter, text },
          { duration: Math.max(note.beats * secondsPerBeat, 0.3) },
        ),
      );
    }
    timers.current.push(setTimeout(() => setIsPlaying(false), excerpt.length * secondsPerBeat * 1000 + 500));
  }

  function stopExcerpt() {
    clearTimers();
    stop();
    setIsPlaying(false);
  }

  /** Switch how the home note sounds: an excerpt that's playing starts again with it. */
  function chooseHomeNote(home: HomeNote) {
    setHomeNote(home);
    if (isPlaying && chosen) {
      playExcerpt(chosen, home);
    }
  }

  /** A note of the scale on its own, from the circle, in the melodies' octave. */
  function playNote(note: CircleNote) {
    stopExcerpt();
    void play(frequencyOf(`${note.id}2`, tone.baseFrequency), { id: note.id, text: `Playing ${note.id}2` });
  }

  const startNote = chosen ? CIRCLE_NOTES.find((note) => note.id === chosen.start) : undefined;

  return (
    <div className="demo mode-excerpts-demo">
      <DemoHeader title={title} />

      {/* A button for each excerpt, by the note it's centered on; starting one stops any other. */}
      <div
        className="demo-toolbar mode-excerpts-choices"
        role="group"
        aria-label="Excerpts, by the note each is centered on"
      >
        {excerpts.map((excerpt) => (
          <button
            key={excerpt.start}
            type="button"
            className="mode-excerpts-play"
            aria-label={`Play the excerpt centered on ${excerpt.start}, in the ${excerpt.mode} mode`}
            aria-pressed={isPlaying && chosen === excerpt}
            onClick={() => playExcerpt(excerpt)}
          >
            ▶ <MathText text={excerpt.start} /> <span className="mode-excerpts-mode">({excerpt.mode})</span>
          </button>
        ))}
        <button type="button" className="mode-excerpts-play" disabled={!isPlaying} onClick={stopExcerpt}>
          ■ Stop
        </button>
      </div>

      {/* How the home note sounds under the melody. */}
      <div className="demo-toolbar mode-excerpts-home">
        <span id={homeNoteId} className="demo-segmented-label">
          Home note
        </span>
        <div className="demo-segmented demo-segmented-compact" role="group" aria-labelledby={homeNoteId}>
          {HOME_NOTES.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={homeNote === value} onClick={() => chooseHomeNote(value)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <p className="demo-status" role="status">
        {playing?.text ??
          (isPlaying
            ? `Playing the excerpt centered on ${chosen?.start}`
            : 'Pick a note to hear music centered on it.')}
      </p>

      <div className="mode-excerpts-circle">
        <OctaveCircle
          notes={CIRCLE_NOTES}
          playingId={playing?.id ?? null}
          rings={startNote ? [{ key: 'start', cents: startNote.cents, color: startNote.color.css }] : []}
          onActivate={playNote}
          label={`The diatonic scale on the octave circle${chosen ? `, with ${chosen.start} circled` : ''}`}
        />
      </div>

      <DemoError error={error} />
    </div>
  );
}
