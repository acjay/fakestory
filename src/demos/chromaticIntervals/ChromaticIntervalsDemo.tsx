/**
 * Interval names in the chromatic scale: pick two notes, each a letter with a
 * flat, natural or sharp, and see the interval from the first up to the
 * second named, with how far it goes counted two ways, as in diatonic
 * interval names. The octave circle shows all twelve notes of the chromatic
 * scale, each named (a sharp with its flat too, F♯/G♭). An arc outside the
 * ring brackets the letters the interval spans; hops inside it count the
 * chromatic steps. A table beside the circle puts the counts side by side.
 */

import { useEffect, useRef, useState } from 'react';

import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { useNotePlayer } from '../useNotePlayer';
import { useTimers } from '../useTimers';
import { NotePicker } from '../intervalNames/IntervalNamesDemo';
import { spell, type SpelledNote } from '../intervalNames/model';
import { centsAtStep } from '../diatonicIntervals/model';
import { SpanCircle } from '../diatonicIntervals/SpanCircle';
import { useSpanMotion } from '../diatonicIntervals/useSpanMotion';
import { letterName, type FifthsNote } from '../sharps/model';
import { chromaticNotesFromParams, chromaticSpan, noteAtStep, stepOf } from './model';

import '../demo.css';
import '../views/OctaveCircle.css';
import '../intervalNames/intervalNames.css';
import '../diatonicIntervals/diatonicIntervals.css';
import './chromaticIntervals.css';

/** What the two notes are called: the interval goes from the bottom one up to the top one. */
const NOTE_NAMES = ['Bottom note', 'Top note'];

/** Each note's color: its picker's edge, and its ring on the circle. */
const COLORS: [string, string] = ['#e8590c', '#1c7ed6'];

/**
 * How the interval plays, as in diatonic interval names: the bottom note held, the natural note of
 * each letter between short and detached, the top note held, a breath, then both together.
 */
const HELD_MS = 700;
const SHORT_MS = 110;
const SHORT_STEP_MS = 220;
const TOP_MS = 1000;
const PAUSE_MS = 250;

/** A note's name on the circle: its letter, and for a sharp, the flat it's also named (F♯/G♭). */
export function chromaticName(note: FifthsNote): string {
  return note.fifths < 7 ? letterName(note.fifths) : `${letterName(note.fifths)}/${letterName(note.fifths - 12)}`;
}

const sameNote = (a: SpelledNote, b: SpelledNote) => a.letter === b.letter && a.accidentals === b.accidentals;

export function ChromaticIntervalsDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [chosen, setChosen] = useState(() => chromaticNotesFromParams(params));
  const { tone, playing, error, play } = useNotePlayer();
  const sequence = useTimers();

  const { interval, letters, steps } = chromaticSpan(chosen[0], chosen[1]);
  const bottomStep = stepOf(chosen[0]);
  const topStep = bottomStep + steps;
  const topIsLower = steps < 0;

  // The interval as the circle draws it, moving to each new pair of notes (see useSpanMotion):
  // easing at one end when one note changes, resetting when both do.
  const previous = useRef(chosen);
  const isOneNote = previous.current.filter((note, index) => !sameNote(note, chosen[index])).length === 1;
  useEffect(() => {
    previous.current = chosen;
  }, [chosen]);
  const place = useSpanMotion(Math.min(bottomStep, topStep), Math.abs(steps), isOneNote);

  function choose(index: number, note: SpelledNote) {
    sequence.clear();
    setChosen((current) => current.map((each, i) => (i === index ? note : each)) as [SpelledNote, SpelledNote]);
  }

  const frequencyOf = (cents: number) => tone.baseFrequency * 2 ** (cents / 1200);

  function playNote(note: FifthsNote) {
    void play(frequencyOf(note.cents), { id: note.id, text: `Playing ${chromaticName(note).replace('/', ' or ')}` });
  }

  /**
   * The bottom note held, the natural note of each letter on the way up short and detached, the
   * top note held, then both together: a walk up the letters, then the interval.
   */
  function playInterval() {
    sequence.clear();
    const low = frequencyOf(centsAtStep(bottomStep));
    const high = frequencyOf(centsAtStep(topStep));
    const [bottom, top] = [noteAtStep(bottomStep), noteAtStep(topStep)];
    const text = `Playing ${spell(chosen[0])} up to ${spell(chosen[1])}`;

    // Each letter between, as its natural note, the first time it comes above the bottom note.
    const middle = letters.slice(1, -1).map((letter) => {
      const natural = stepOf({ letter, accidentals: 0 });
      return bottomStep + ((((natural - bottomStep) % 12) + 12) % 12);
    });
    const topAt = HELD_MS + middle.length * SHORT_STEP_MS;

    sequence.at(
      0,
      () => void play(low, { id: bottom.id, text }, { articulation: 'sustain', duration: HELD_MS / 1000 }),
    );
    middle.forEach((step, index) =>
      sequence.at(
        HELD_MS + index * SHORT_STEP_MS,
        () =>
          void play(
            frequencyOf(centsAtStep(step)),
            { id: noteAtStep(step).id, text },
            { articulation: 'sustain', duration: SHORT_MS / 1000 },
          ),
      ),
    );
    sequence.at(
      topAt,
      () => void play(high, { id: top.id, text }, { articulation: 'sustain', duration: TOP_MS / 1000 }),
    );
    sequence.at(
      topAt + TOP_MS + PAUSE_MS,
      () => void play([low, high], { id: 'both', ids: [bottom.id, top.id], text }),
    );
  }

  const playingIds = playing?.ids ?? (playing?.id ? [playing.id] : []);
  const count = (number: number, word: string) => `${number} ${word}${Math.abs(number) === 1 ? '' : 's'}`;

  return (
    <div className="demo diatonic-intervals-demo">
      <DemoHeader title={title} />

      {/* Four quadrants: the notes' pickers and the circle on top; the interval and its counts below. */}
      <div className="diatonic-intervals-quadrants">
        <div className="diatonic-intervals-explorer">
          <div className="interval-names-pickers">
            {chosen.map((note, index) => (
              <NotePicker
                key={index}
                label={NOTE_NAMES[index]}
                color={COLORS[index]}
                note={note}
                singleAccidental
                onChange={(next) => choose(index, next)}
              />
            ))}
          </div>
        </div>

        <div className="diatonic-intervals-circle">
          <SpanCircle
            place={place}
            colors={COLORS}
            nameOf={chromaticName}
            allNotes
            letterCount={letters.length}
            topIsLower={topIsLower}
            playingIds={playingIds}
            onActivate={playNote}
            label={`Octave circle with the twelve notes of the chromatic scale. ${spell(chosen[0])} is ringed as the bottom note and ${spell(chosen[1])} as the top note: ${interval.name}, spanning ${count(letters.length, 'letter')} and ${count(steps, 'chromatic step')}.`}
          />
        </div>

        <div className="diatonic-intervals-result">
          <output className="diatonic-intervals-name" aria-live="polite">
            {spell(chosen[0])} up to {spell(chosen[1])}: <strong>{interval.name}</strong> ({interval.short})
            {topIsLower && <span className="chromatic-intervals-lower">The top note sounds lower.</span>}
          </output>
          <button type="button" onClick={playInterval}>
            ▶ Play the interval
          </button>
        </div>

        <table className="diatonic-intervals-table">
          <tbody>
            <tr>
              <th scope="row">Diatonic steps taken</th>
              <td>{letters.length - 1}</td>
            </tr>
            <tr>
              <th scope="row">Diatonic notes spanned</th>
              <td>{letters.length}</td>
            </tr>
            <tr className="diatonic-intervals-group">
              <th scope="row">Chromatic steps taken</th>
              <td>{steps < 0 ? `−${-steps}` : steps}</td>
            </tr>
            <tr>
              <th scope="row">Chromatic notes spanned</th>
              <td>{Math.abs(steps) + 1}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <DemoError error={error} />
    </div>
  );
}
