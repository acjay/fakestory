/**
 * Diatonic interval names: pick two natural notes and see the interval from
 * the first up to the second named, with how far it goes counted two ways.
 * The octave circle shows the seven natural notes, and the five sharps
 * between them as small, pale, unlabeled marks. An arc outside the ring
 * brackets the natural notes the interval spans; hops inside it count the
 * chromatic steps. A table beside the circle puts the counts side by side:
 * steps taken, and notes spanned (one more, since both ends count).
 */

import { useEffect, useRef, useState, type CSSProperties } from 'react';

import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { useNotePlayer } from '../useNotePlayer';
import { useTimers } from '../useTimers';
import { LETTERS } from '../intervalNames/model';
import { IntervalDial } from './IntervalDial';
import { letterName, type FifthsNote } from '../sharps/model';
import { CHROMATIC_BY_PITCH, isOneLetterApart, lettersFromParams, noteFor, spanBetween, type Place } from './model';
import { SpanCircle } from './SpanCircle';
import { useSpanMotion } from './useSpanMotion';

import '../demo.css';
import '../views/OctaveCircle.css';
import '../intervalNames/intervalNames.css';
import './diatonicIntervals.css';

/** What the two notes are called: the interval goes from the bottom one up to the top one. */
const NOTE_NAMES = ['Bottom note', 'Top note'];

/** Each note's color: its picker's edge, and its ring on the circle. */
const COLORS: [string, string] = ['#e8590c', '#1c7ed6'];

/**
 * How the interval plays: the bottom note held (and the next note following straight on), each
 * natural note between short and detached, the top note held, a breath, then both together.
 */
const HELD_MS = 700;
const SHORT_MS = 110;
const SHORT_STEP_MS = 220;
const TOP_MS = 1000;
const PAUSE_MS = 250;

export function DiatonicIntervalsDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [letters, setLetters] = useState(() => lettersFromParams(params));
  const { tone, playing, error, play } = useNotePlayer();
  const sequence = useTimers();

  const { interval, chromatic, diatonic } = spanBetween(letters[0], letters[1]);
  const [first, second] = letters.map(noteFor);

  // The interval as the circle draws it, moving to each new pair of notes (see useSpanMotion).
  const previous = useRef(letters);
  const isOneStep = isOneLetterApart(previous.current, letters);
  useEffect(() => {
    previous.current = letters;
  }, [letters]);
  const place = useSpanMotion(CHROMATIC_BY_PITCH.indexOf(first), chromatic.length - 1, isOneStep);

  function choose(index: number, letter: string) {
    sequence.clear();
    setLetters((current) => current.map((each, i) => (i === index ? letter : each)) as [string, string]);
  }

  function chooseBoth(next: [string, string]) {
    sequence.clear();
    setLetters(next);
  }

  const frequencyOf = (cents: number) => tone.baseFrequency * 2 ** (cents / 1200);

  function playNote(note: FifthsNote) {
    void play(frequencyOf(note.cents), { id: note.id, text: `Playing ${letterName(note.fifths)}` });
  }

  /**
   * The bottom note held, the natural notes on the way up short and detached,
   * the top note held, then both together: a walk up the span, then the interval.
   */
  function playInterval() {
    sequence.clear();
    const low = frequencyOf(first.cents);
    const frequencyAt = (place: Place) => low * 2 ** ((place.cents - diatonic[0].cents) / 1200);
    const high = low * 2 ** (interval.cents / 1200);
    const text = `Playing ${letters[0]} up to ${letters[1]}`;
    const middle = diatonic.slice(1, -1);
    const topAt = HELD_MS + middle.length * SHORT_STEP_MS;

    sequence.at(0, () => void play(low, { id: first.id, text }, { articulation: 'sustain', duration: HELD_MS / 1000 }));
    middle.forEach((place, index) =>
      sequence.at(
        HELD_MS + index * SHORT_STEP_MS,
        () =>
          void play(
            frequencyAt(place),
            { id: place.note.id, text },
            { articulation: 'sustain', duration: SHORT_MS / 1000 },
          ),
      ),
    );
    sequence.at(
      topAt,
      () => void play(high, { id: second.id, text }, { articulation: 'sustain', duration: TOP_MS / 1000 }),
    );
    sequence.at(
      topAt + TOP_MS + PAUSE_MS,
      () => void play([low, high], { id: 'both', ids: [first.id, second.id], text }),
    );
  }

  const playingIds = playing?.ids ?? (playing?.id ? [playing.id] : []);
  const steps = (count: number, kind: string) => `${count} ${kind} step${count === 1 ? '' : 's'}`;
  const notes = (count: number, kind: string) => `${count} ${kind} note${count === 1 ? '' : 's'}`;

  return (
    <div className="demo diatonic-intervals-demo">
      <DemoHeader title={title} />

      {/* Four quadrants: the notes' picker and the circle on top; the interval and its counts below. */}
      <div className="diatonic-intervals-quadrants">
        <div className="diatonic-intervals-explorer">
          {params.get('picker') === 'dial' ? (
            <IntervalDial letters={letters} colors={COLORS} onChange={chooseBoth} />
          ) : (
            <div className="interval-names-pickers">
              {letters.map((letter, index) => (
                <fieldset
                  key={index}
                  className="interval-names-picker"
                  style={{ '--picker-color': COLORS[index] } as CSSProperties}
                >
                  <legend>
                    {NOTE_NAMES[index]}: <strong>{letter}</strong>
                  </legend>
                  <div
                    className="demo-segmented demo-segmented-compact"
                    role="group"
                    aria-label={`${NOTE_NAMES[index]} letter`}
                  >
                    {LETTERS.map((each) => (
                      <button
                        key={each}
                        type="button"
                        aria-pressed={letter === each}
                        onClick={() => choose(index, each)}
                      >
                        {each}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          )}
        </div>

        <div className="diatonic-intervals-circle">
          <SpanCircle
            place={place}
            colors={COLORS}
            nameOf={(note) => letterName(note.fifths)}
            playingIds={playingIds}
            onActivate={playNote}
            label={`Octave circle with the natural notes and the sharps between them. ${letters[0]} is ringed as the bottom note and ${letters[1]} as the top note: ${interval.name}, spanning ${notes(diatonic.length, 'natural')} and ${steps(chromatic.length - 1, 'chromatic')}.`}
          />
        </div>

        <div className="diatonic-intervals-result">
          <output className="diatonic-intervals-name" aria-live="polite">
            {letters[0]} up to {letters[1]}: <strong>{interval.name}</strong> ({interval.short})
          </output>
          <button type="button" onClick={playInterval}>
            ▶ Play the interval
          </button>
        </div>

        <table className="diatonic-intervals-table">
          <tbody>
            <tr>
              <th scope="row">Diatonic steps taken</th>
              <td>{diatonic.length - 1}</td>
            </tr>
            <tr>
              <th scope="row">Diatonic notes spanned</th>
              <td>{diatonic.length}</td>
            </tr>
            <tr className="diatonic-intervals-group">
              <th scope="row">Chromatic steps taken</th>
              <td>{chromatic.length - 1}</td>
            </tr>
            <tr>
              <th scope="row">Chromatic notes spanned</th>
              <td>{chromatic.length}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <DemoError error={error} />
    </div>
  );
}
