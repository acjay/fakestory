/**
 * The circle of fifths: the diatonic scale's notes in the order the fifths
 * stack them (α, β, γ, …), evenly around a circle, with the cents from each
 * note to the next between them. Every step is a perfect fifth except the
 * one that closes the circle, from η back to α.
 *
 * Unlike the octave circle, it draws no ring, since the notes aren't placed
 * by pitch. Each note plays in the home octave, or an octave up or down with
 * Shift or Ctrl/⌘, as elsewhere.
 */

import { useState, type KeyboardEvent, type MouseEvent } from 'react';

import { formatDistance, spokenDistance } from '../../music/pitchDistances';
import { usePitchUnits } from '../../pitchUnits';
import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { OCTAVE_SHORTCUTS, frequencyFor, octaveFor } from '../scaleGenerator/model';
import { useNotePlayer } from '../useNotePlayer';
import { NoteLabel, NoteLetterTitle } from '../views/NoteLabel';
import { FIFTH_CENTS, fifthsNotes, fifthsSteps, sizeFromParams, type FifthsNote } from './model';

import '../demo.css';
import '../views/OctaveCircle.css';
import './circleOfFifths.css';

const SIZE = 360;

/** Room around the circle for the step labels. */
const PADDING = 22;
const CENTER = SIZE / 2;
const RADIUS = 130;
const MARK_RADIUS = 22;

/** With many notes (e.g. all 12), smaller marks, and labels further out, so nothing crowds. */
const CROWDED = 8;
const CROWDED_MARK_RADIUS = 17;
const CROWDED_STEP_OFFSET = 36;

/** How far outside the notes' circle the step labels sit. */
const STEP_OFFSET = 24;

/** Where the nth of `count` places around the circle is: the first at the top, then clockwise. */
function place(index: number, count: number, radius = RADIUS): [number, number] {
  const angle = (index / count) * 2 * Math.PI - Math.PI / 2;
  return [CENTER + radius * Math.cos(angle), CENTER + radius * Math.sin(angle)];
}

export function CircleOfFifthsDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [notes] = useState(() => fifthsNotes(sizeFromParams(params)));
  const steps = fifthsSteps(notes);
  const isCrowded = notes.length > CROWDED;
  const markRadius = isCrowded ? CROWDED_MARK_RADIUS : MARK_RADIUS;
  const stepOffset = isCrowded ? CROWDED_STEP_OFFSET : STEP_OFFSET;
  const { tone, playing, error, play } = useNotePlayer();
  const units = usePitchUnits();

  function playNote(note: FifthsNote, event: MouseEvent | KeyboardEvent) {
    const octave = octaveFor(0, { shift: event.shiftKey, down: event.ctrlKey || event.metaKey });
    void play(frequencyFor(note.cents, octave, tone.baseFrequency), { id: note.id, text: `Playing ${note.label}` });
  }

  return (
    <div className="demo circle-of-fifths-demo">
      <DemoHeader title={title} />

      <svg
        className="circle-of-fifths"
        viewBox={`${-PADDING} ${-PADDING} ${SIZE + 2 * PADDING} ${SIZE + 2 * PADDING}`}
        role="group"
        aria-label={`The ${notes.length} notes in the order the fifths stack them, each step ${spokenDistance(formatDistance(FIFTH_CENTS, units))} but the last.`}
        aria-description={OCTAVE_SHORTCUTS}
      >
        {/* The distance from each note to the next, between them, a little outside, clear of the notes. */}
        {steps.map((step, index) => {
          const [x, y] = place(index + 0.5, notes.length, RADIUS + stepOffset);
          const isFifth = Math.abs(step.cents - FIFTH_CENTS) < 1;
          return (
            <text
              key={step.from.id}
              className={`circle-of-fifths-step${isFifth ? '' : ' is-odd'}${isCrowded ? ' is-small' : ''}`}
              x={x}
              y={y}
              aria-hidden="true"
            >
              {formatDistance(step.cents, units, { signed: true })}
            </text>
          );
        })}

        {notes.map((note, index) => {
          const [x, y] = place(index, notes.length);
          const isPlaying = playing?.id === note.id;
          return (
            <g
              key={note.id}
              className={`octave-circle-note${isPlaying ? ' octave-circle-note-playing' : ''}`}
              role="button"
              tabIndex={0}
              aria-label={`${note.label}, ${spokenDistance(formatDistance(note.cents, units))}`}
              aria-pressed={isPlaying}
              onClick={(event) => playNote(note, event)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  playNote(note, event);
                }
              }}
            >
              <NoteLetterTitle name={note.label} />
              {isPlaying && <circle className="note-pulse" cx={x} cy={y} r={markRadius} stroke={note.color.css} />}
              <circle className="octave-circle-focus" cx={x} cy={y} r={markRadius + 4} />
              <circle cx={x} cy={y} r={markRadius} fill={note.color.css} />
              <NoteLabel
                name={note.label}
                x={x}
                y={y}
                fill={note.color.text}
                fontSize={isCrowded ? 15 : 18}
                className="octave-circle-label"
              />
            </g>
          );
        })}
      </svg>

      <DemoError error={error} />
    </div>
  );
}
