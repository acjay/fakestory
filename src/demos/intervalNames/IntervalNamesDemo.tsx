/**
 * Interval names: pick two notes, each a letter with any number of sharps or
 * flats, and see the interval from the first up to the second named, e.g.
 * "perfect fifth (P5)", however wacky ("triply augmented fourth"), with its
 * size in Pythagorean tuning. The octave circle rings both notes in their
 * pickers' colors, among the seven natural notes, with an arc from the first
 * to the second. A button plays them one after the other, then together.
 *
 * Naming intervals is the same demo with one sharp or flat at most: each
 * note's sharps-and-flats dial becomes a choice of three, ♭, ♮ or ♯.
 */

import { useState, type CSSProperties } from 'react';

import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { useNotePlayer } from '../useNotePlayer';
import { useTimers } from '../useTimers';
import { OctaveCircle, type CircleNote } from '../views/OctaveCircle';
import { fifthsNotes, letterName } from '../sharps/model';
import {
  accidentalName,
  fifthsFromF,
  intervalBetween,
  LETTERS,
  MAX_ACCIDENTALS,
  notesFromParams,
  spell,
  type SpelledNote,
} from './model';

import '../demo.css';
import '../diatonicNames/diatonicNames.css';
import './intervalNames.css';
import { Chevron } from '../Chevron';

/** What the two notes are called: the interval goes from the bottom one up to the top one. */
const NOTE_NAMES = ['Bottom note', 'Top note'];

/** Each note's color: its picker's edge, and its ring on the circle. */
const COLORS = ['#e8590c', '#1c7ed6'];

/** The seven natural notes, always on the circle, by their places in the fifths from F. */
const NATURALS = [0, 1, 2, 3, 4, 5, 6];

/** The time between the notes when the interval plays, then together. */
const NOTE_MS = 700;

/** The choices with one sharp or flat at most, left to right. */
const SINGLE_ACCIDENTALS = [-1, 0, 1];

/** Naming intervals: interval names with one sharp or flat at most on each note. */
export function NamingIntervalsDemo(props: { params: URLSearchParams; title: string }) {
  return <IntervalNamesDemo {...props} singleAccidental />;
}

export function IntervalNamesDemo({
  params,
  title,
  singleAccidental = false,
}: {
  params: URLSearchParams;
  title: string;
  /** One sharp or flat at most, chosen from three, rather than any number on a dial. */
  singleAccidental?: boolean;
}) {
  const [chosen, setChosen] = useState(() => {
    const notes = notesFromParams(params);
    if (!singleAccidental) {
      return notes;
    }
    return notes.map((note) => ({ ...note, accidentals: Math.sign(note.accidentals) })) as [SpelledNote, SpelledNote];
  });
  const { tone, playing, error, play } = useNotePlayer();
  const sequence = useTimers();

  const interval = intervalBetween(chosen[0], chosen[1]);
  const fifths = chosen.map(fifthsFromF);
  const notes = fifthsNotes([...new Set([...NATURALS, ...fifths])]);
  const [first, second] = fifths.map((each) => notes.find((note) => note.fifths === each)!);

  function choose(index: number, note: SpelledNote) {
    sequence.clear();
    setChosen((current) => current.map((each, i) => (i === index ? note : each)) as [SpelledNote, SpelledNote]);
  }

  const frequencyOf = (cents: number) => tone.baseFrequency * 2 ** (cents / 1200);

  function playNote(note: CircleNote) {
    void play(frequencyOf(note.cents), { id: note.id, text: `Playing ${letterName(fifthsOf(note))}` });
  }
  const fifthsOf = (note: CircleNote) => notes.find((each) => each.id === note.id)?.fifths ?? 0;

  /** The first note, the second the interval above it, then both together. */
  function playInterval() {
    sequence.clear();
    const low = frequencyOf(first.cents);
    const high = low * 2 ** (interval.cents / 1200);
    const text = `Playing ${spell(chosen[0])} and ${spell(chosen[1])}`;

    sequence.at(0, () => void play(low, { id: first.id, text }));
    sequence.at(NOTE_MS, () => void play(high, { id: second.id, text }));
    sequence.at(2 * NOTE_MS, () => void play([low, high], { id: 'both', ids: [first.id, second.id], text }));
  }

  const cents = Math.round(interval.cents);

  return (
    <div className="demo diatonic-names-demo interval-names-demo">
      <DemoHeader title={title} />

      <div className="interval-names-pickers">
        {chosen.map((note, index) => (
          <NotePicker
            key={index}
            label={NOTE_NAMES[index]}
            color={COLORS[index]}
            note={note}
            singleAccidental={singleAccidental}
            onChange={(next) => choose(index, next)}
          />
        ))}
      </div>

      <div className="interval-names-result">
        <output className="interval-names-name" aria-live="polite">
          {spell(chosen[0])} up to {spell(chosen[1])}: <strong>{interval.name}</strong> ({interval.short})
        </output>
        <span className="interval-names-size">
          {cents < 0 ? '−' : '+'}
          {Math.abs(cents)}¢{cents < 0 ? ', so the top note is a little lower' : ''}
        </span>
        <button type="button" onClick={playInterval}>
          ▶ Play the interval
        </button>
      </div>

      <DemoError error={error} />

      <div className="diatonic-names-circle">
        <OctaveCircle
          notes={notes}
          showGaps={false}
          names={notes.map((note) => ({ key: note.id, text: letterName(note.fifths), cents: note.cents }))}
          nameRows={2}
          rings={[
            { key: 'first', cents: first.cents, noteId: first.id, color: COLORS[0] },
            { key: 'second', cents: second.cents, noteId: second.id, color: COLORS[1], isDashed: true, outset: 5 },
          ]}
          move={{ from: first.cents, to: first.cents + interval.cents, label: `${interval.short}` }}
          playingId={playing?.id}
          playingIds={playing?.ids}
          onActivate={playNote}
          label={`Octave circle with the natural notes, ${spell(chosen[0])} ringed as the bottom note and ${spell(chosen[1])} as the top note, a ${interval.name} apart.`}
        />
      </div>
    </div>
  );
}

/**
 * One note's picker, edged in the note's color: a dial for its letter, and a
 * dial for its sharps or flats, or with singleAccidental, a choice of ♭, ♮ or ♯.
 */
function NotePicker({
  label,
  color,
  note,
  singleAccidental,
  onChange,
}: {
  label: string;
  color: string;
  note: SpelledNote;
  singleAccidental: boolean;
  onChange: (note: SpelledNote) => void;
}) {
  return (
    <fieldset className="interval-names-picker" style={{ '--picker-color': color } as CSSProperties}>
      <legend>
        {label}: <strong>{spell(note)}</strong>
      </legend>

      <LetterDial label={`${label} letter`} letter={note.letter} onChange={(letter) => onChange({ ...note, letter })} />

      {singleAccidental ? (
        <div
          className="demo-segmented demo-segmented-compact accidental-choice"
          role="group"
          aria-label={`${label} sharp, natural or flat`}
        >
          {SINGLE_ACCIDENTALS.map((accidentals) => (
            <button
              key={accidentals}
              type="button"
              aria-pressed={note.accidentals === accidentals}
              aria-label={accidentalName(accidentals)}
              onClick={() => onChange({ ...note, accidentals })}
            >
              <AccidentalSign accidentals={accidentals} />
            </button>
          ))}
        </div>
      ) : (
        <AccidentalDial
          label={`${label} sharps and flats`}
          accidentals={note.accidentals}
          onChange={(accidentals) => onChange({ ...note, accidentals })}
        />
      )}
    </fieldset>
  );
}

/**
 * A dial through the letters, like the sharps-and-flats dial below it: the
 * note's letter in the middle, and the letters either side, wrapping from G
 * round to A.
 */
function LetterDial({
  label,
  letter,
  onChange,
}: {
  label: string;
  letter: string;
  onChange: (letter: string) => void;
}) {
  const shifted = (by: number) => LETTERS[(LETTERS.indexOf(letter) + by + LETTERS.length) % LETTERS.length];
  const side = (direction: -1 | 1) => (
    <button
      type="button"
      className="step-dial-shift"
      aria-label={`Make it ${shifted(direction)}`}
      onClick={() => onChange(shifted(direction))}
    >
      {direction < 0 && <Chevron direction="left" />}
      <span className="letter-dial-neighbor">{shifted(direction)}</span>
      {direction > 0 && <Chevron direction="right" />}
    </button>
  );

  return (
    <div className="step-dial accidental-dial letter-dial" role="group" aria-label={label}>
      {side(-1)}
      <output className="accidental-dial-current" aria-live="polite">
        {letter}
      </output>
      {side(1)}
    </div>
  );
}

/**
 * A dial through the sharps and flats, styled like the step dial: the note's
 * accidentals now in the middle (♮, ♯, 2×♯, …), and either side what one step
 * flatter or sharper gives. So from a sharp, the flat side reads ♮: a step
 * towards flat takes a sharp away rather than adding a flat.
 */
function AccidentalDial({
  label,
  accidentals,
  onChange,
}: {
  label: string;
  accidentals: number;
  onChange: (accidentals: number) => void;
}) {
  const side = (direction: -1 | 1) => {
    const next = accidentals + direction;
    const available = Math.abs(next) <= MAX_ACCIDENTALS;
    return (
      <button
        type="button"
        className="step-dial-shift"
        aria-label={available ? `Make it ${accidentalName(next)}` : undefined}
        disabled={!available}
        onClick={() => onChange(next)}
      >
        {direction < 0 && <Chevron direction="left" />}
        {available && <AccidentalSign accidentals={next} />}
        {direction > 0 && <Chevron direction="right" />}
      </button>
    );
  };

  return (
    <div className="step-dial accidental-dial" role="group" aria-label={label}>
      {side(-1)}
      <output className="accidental-dial-current" aria-live="polite" aria-label={accidentalName(accidentals)}>
        <AccidentalSign accidentals={accidentals} />
      </output>
      {side(1)}
    </div>
  );
}

/**
 * A sign for the dial: ♮, ♯, ♭, or a count for more than one (2×♯, 3×♭), clearer than 𝄪 and 𝄫.
 * The sign is what matters, so it's drawn large and the count small beside it.
 */
function AccidentalSign({ accidentals }: { accidentals: number }) {
  const count = Math.abs(accidentals);
  const sign = count === 0 ? '♮' : accidentals > 0 ? '♯' : '♭';
  return (
    <span className="accidental-sign">
      {count > 1 && <span className="accidental-sign-count">{count}×</span>}
      <span className="accidental-sign-symbol">{sign}</span>
    </span>
  );
}
