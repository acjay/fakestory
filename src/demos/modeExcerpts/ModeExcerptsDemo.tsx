/**
 * The mode excerpts demo: short pieces of real music, each centered on a
 * different note of our diatonic scale, all played on that one scale. The
 * octave circle shows the scale, lights up each note as it sounds, and
 * circles the note the excerpt is centered on, which a soft drone holds
 * underneath, so the ear hears it as home.
 *
 * Excerpts are labeled only by that note, e.g. β, not by the name of their
 * mode: the story introduces those itself. With `start=β,δ`, only those
 * excerpts are offered.
 */

import { useEffect, useRef, useState } from 'react';

import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { MathText } from '../MathText';
import { useNotePlayer } from '../useNotePlayer';
import { OctaveCircle, type CircleNote } from '../views/OctaveCircle';
import { CIRCLE_NOTES, excerptsFromParams, frequencyOf, type Excerpt } from './model';

import '../demo.css';
import './modeExcerpts.css';

/** How loud the drone is, next to the melody. */
const DRONE_LEVEL = 0.35;

export function ModeExcerptsDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [excerpts] = useState(() => excerptsFromParams(params));
  const { tone, playing, error, play, stop } = useNotePlayer();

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

  function playExcerpt(excerpt: Excerpt) {
    clearTimers();
    stop();
    setChosen(excerpt);
    setIsPlaying(true);

    const secondsPerBeat = 60 / excerpt.beatsPerMinute;
    const text = `Playing the excerpt centered on ${excerpt.start}`;

    // The drone first, for the whole excerpt, then each note at its beat. Notes on the
    // first beat play right away, from the click, so browsers allow the sound.
    void play(
      frequencyOf(excerpt.drone, tone.baseFrequency),
      { id: 'drone', text },
      { part: 'drone', articulation: 'sustain', level: DRONE_LEVEL, duration: excerpt.length * secondsPerBeat + 0.5 },
    );
    for (const note of excerpt.melody) {
      const start = () =>
        void play(
          frequencyOf(note.name, tone.baseFrequency),
          { id: note.letter, text },
          { duration: Math.max(note.beats * secondsPerBeat, 0.3) },
        );
      if (note.beat === 0) {
        start();
      } else {
        timers.current.push(setTimeout(start, note.beat * secondsPerBeat * 1000));
      }
    }
    timers.current.push(setTimeout(() => setIsPlaying(false), excerpt.length * secondsPerBeat * 1000 + 500));
  }

  function stopExcerpt() {
    clearTimers();
    stop();
    setIsPlaying(false);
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
            aria-label={`Play the excerpt centered on ${excerpt.start}`}
            aria-pressed={isPlaying && chosen === excerpt}
            onClick={() => playExcerpt(excerpt)}
          >
            ▶ <MathText text={excerpt.start} />
          </button>
        ))}
        <button type="button" className="mode-excerpts-play" disabled={!isPlaying} onClick={stopExcerpt}>
          ■ Stop
        </button>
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
