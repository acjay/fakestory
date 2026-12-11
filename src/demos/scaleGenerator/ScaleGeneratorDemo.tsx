/**
 * The scale generator: grow a scale by stacking fifths, and watch how evenly
 * its notes divide the octave. Rebuilt from the "ever-tightening circle"
 * CodePen on the shared engine, colors and octave circle.
 *
 * With `modes=1`, a fixed scale instead turns to start on any of its notes,
 * and plays the scale from there: the same spacings, from another note.
 * With `pinned=1` too, the scale always starts at the base tone, so only its
 * shape changes.
 *
 * With `diatonic=lydian` too, on the 12 chromatic notes, it picks out our
 * diatonic scale from the note at the top: its notes ringed, a table of their
 * gaps, and the play button plays it. With `anchor=1` as well, the two shift
 * apart: one stepper turns the circle to put another chromatic note at the
 * top, at the base tone, the scale's first note moving along so the scale
 * stays about where it is, and another moves the diatonic scale's first
 * note around the circle. With `anchor=fixed`, only the second: the circle stays.
 *
 * With `tune=linus-and-lucy` (or several, comma-separated), a button for
 * each plays an excerpt of a real piece in the scale, lighting up its notes on the circle as they sound.
 * With `modes=1` too (and no diatonic scale), it plays in the mode from the
 * note at the top: each note on the same degree of that mode, e.g. Amazing
 * Grace, written in α's pentatonic scale, in ε's.
 */

import { useState } from 'react';

import { ratioToCents } from '../../music/pitch';
import { formatDistance, spokenDistance } from '../../music/pitchDistances';
import { usePitchUnits } from '../../pitchUnits';
import { PERFECT_FIFTH } from '../../music/pitchClasses';
import { prefersReducedMotion } from '../../motion';
import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { MathText } from '../MathText';
import { NoteStepper } from '../NoteStepper';
import { StepControls } from '../StepControls';
import { useModifierKeys } from '../useModifierKeys';
import { useNotePlayer } from '../useNotePlayer';
import { useSlide } from '../useSlide';
import { useTimers } from '../useTimers';
import { OctaveCircle, type CircleNote, type Modifiers } from '../views/OctaveCircle';
import {
  circleNotes,
  frequencyFor,
  scaleStepCaption,
  scaleFrom,
  startIndexFromParams,
  MIN_SIZE,
  OCTAVE_NAMES,
  OCTAVE_SHORTCUTS,
  octaveFor,
  optionsFromParams,
  type OctaveChoice,
} from './model';

import { DiatonicScaleTable, GapsTable, NORMAL_DIATONIC, NotesTable } from './ScaleTables';
import { tuneNote, tuneNoteInMode, tuneNoteInScale, type Tune } from './tunes';
import { useCircleTurns } from './useCircleTurns';

import '../demo.css';
import './scaleGenerator.css';

export function ScaleGeneratorDemo({ params, title }: { params: URLSearchParams; title: string }) {
  // What the embed URL sets, read once (see model.ts).
  const [options] = useState(() => optionsFromParams(params));
  const { size: startSize, maxSize, isFixed, tableKind, captions } = options;
  const { hasModes, isPinned, turns, hasScaleButton, hasDiatonic, anchor, tunes } = options;

  const [size, setSize] = useState(startSize);
  const [octave, setOctave] = useState<OctaveChoice>(0);
  const { tone, playing, parts, error, play, stop } = useNotePlayer();
  const units = usePitchUnits();

  // Modes: which note the scale starts on, the circle turned to bring it to the top (see useCircleTurns).
  const aroundOctave = [...circleNotes(size)].sort((a, b) => a.cents - b.cents);
  const circle = useCircleTurns({
    aroundOctave,
    startFrom: () => startIndexFromParams(params, aroundOctave),
    turns: hasModes && turns,
    hasDiatonic,
  });
  const { startIndex, anchorIndex, rotation, diatonicScale, ringPlaces, noteAt, aboveTop } = circle;
  const startNote = aroundOctave[startIndex];

  // With anchor=1, the chromatic note at the top (sounding at the base tone) shifts on its own,
  // turning the circle, apart from the diatonic scale's first note. With anchor=fixed, the circle
  // stays put: only the diatonic scale moves.
  const hasAnchor = anchor !== null;
  const isAnchorFixed = anchor === 'fixed';

  // The notes of a scale or tune being played, one after another, and the tune playing, if the
  // URL names any to play on the circle, until it ends or is stopped.
  const sequence = useTimers();
  const [playingTune, setPlayingTune] = useState<string | null>(null);

  // While Shift and/or Ctrl/⌘ are held, the octave they'd play in instead
  // of the chosen one, highlighted on the control.
  const held = useModifierKeys();
  const overridden = held.shift || held.down ? octaveFor(octave, held) : null;

  // Adding a note, it slides a fifth clockwise from the previous one, with an
  // arc behind it counting up to +702¢; the previous note sounds, then the new
  // one a fifth above it as it lands. Going round past α folds it into the
  // octave on its own. `growth` counts additions, restarting the slide.
  const [growth, setGrowth] = useState(0);
  const [showsMove, setShowsMove] = useState(false);
  const progress = useSlide(growth, growth > 0, SLIDE_MS);
  const landing = useTimers();

  const settled = circleNotes(size);

  // Every scale the reader can reach (steps from the start, or any size with
  // the − and + buttons), so the circle keeps one height throughout. Past the
  // most notes that get gap labels, more notes only shrink the marks.
  const smallest = captions || isFixed ? startSize : MIN_SIZE;
  const largest = isFixed ? startSize : Math.min(maxSize, 30);
  const reachableNotes = Array.from({ length: Math.max(0, largest - smallest + 1) }, (_, i) =>
    circleNotes(smallest + i),
  );
  const newest = showsMove && size > 1 ? settled[size - 1] : null;
  const previous = newest ? settled[size - 2] : null;
  const sliding = newest !== null && progress < 1;
  const slidCents = previous ? previous.cents + FIFTH_CENTS * progress : 0;

  const notes =
    sliding && newest ? settled.map((note) => (note === newest ? { ...note, cents: slidCents } : note)) : settled;
  const move =
    previous && newest
      ? { from: previous.cents, to: slidCents, label: formatDistance(FIFTH_CENTS * progress, units, { signed: true }) }
      : null;

  function grow() {
    landing.clear();
    const next = size + 1;
    setSize(next);
    setGrowth((count) => count + 1);
    setShowsMove(true);

    // The previous note now (from the click, so browsers allow the sound),
    // then the new note, a fifth above it, as it lands.
    const from = circleNotes(next)[next - 2];
    const to = circleNotes(next)[next - 1];
    const fromFrequency = frequencyFor(from.cents, octave, tone.baseFrequency);
    void play(fromFrequency, { id: from.id, text: `Playing ${from.label}` });

    landing.at(
      prefersReducedMotion() ? 600 : SLIDE_MS,
      () => void play(fromFrequency * PERFECT_FIFTH, { id: to.id, text: `Playing ${to.label}` }),
    );
  }

  function shrink() {
    landing.clear();
    setSize(size - 1);
    setShowsMove(false);
  }

  // How many rows the notes table holds room for: every note a step-through will reach.
  const noteSlots = captions ? Math.max(maxSize, size) : size;

  /**
   * Turn the circle one note on (+1, clockwise, up) or back (-1), and sound
   * the note now at the top. Pinned, it would always sound the same, so it
   * doesn't.
   */
  function shiftStart(direction: 1 | -1) {
    sequence.clear();
    setPlayingTune(null);
    const next = circle.shiftStart(direction);
    if (!isPinned) {
      playNote(next, { shift: false, down: false });
    }
  }

  /** With anchor=1: put another chromatic note at the top, at the base tone (see useCircleTurns). */
  function shiftAnchor(direction: 1 | -1) {
    sequence.clear();
    circle.shiftAnchor(direction);
  }

  /** With anchor=1: move the diatonic scale's first note round the circle (see useCircleTurns). */
  function shiftDiatonic(direction: 1 | -1) {
    sequence.clear();
    circle.shiftDiatonic(direction);
  }

  /**
   * Play the tune: each dyad (or note) at its beat, at the pitch of the
   * piece's key, with its notes lit up on the circle while they sound.
   */
  function playTune(tune: Tune) {
    sequence.clear();
    setPlayingTune(tune.name);
    const playOctave = octaveFor(octave, { shift: false, down: false });
    const msPerBeat = 60_000 / tune.beatsPerMinute;

    // The melody, then the bass alongside it, each in its own part.
    for (const [part, events] of [
      ['melody', tune.melody],
      ['bass', tune.bass ?? []],
    ] as const) {
      for (const event of events) {
        // With a diatonic scale picked out, a diatonic tune plays in that version of the
        // scale, from its 5th note (or whichever is the tune's key note), its key note at
        // its usual pitch, so you hear how the tuning around it changes. In any other
        // modes demo, it plays in the mode starting at the top: pinned, from the tune's
        // own key note; otherwise from the starting note's own pitch.
        const notes = event.notes.flatMap(
          (name) =>
            (diatonicScale && tune.keyDegree !== undefined
              ? tuneNoteInScale(name, diatonicScale, NORMAL_DIATONIC, tune.keyDegree, {
                  transposedFrom: turns ? null : startNote.cents,
                })
              : hasModes && !diatonicScale
                ? tuneNoteInMode(name, aroundOctave, scaleFrom(aroundOctave, startIndex), {
                    transposedFrom: isPinned ? 0 : startNote.cents,
                  })
                : tuneNote(name, aroundOctave)) ?? [],
        );

        sequence.at(
          event.beat * msPerBeat,
          () =>
            void play(
              notes.map(({ cents }) => tune.tonicFrequency * 2 ** (cents / 1200 + playOctave)),
              {
                id: notes.map(({ note }) => note.id).join(' '),
                ids: notes.map(({ note }) => note.id),
                text: `Playing ${tune.name}`,
              },
              { part: part === 'melody' ? undefined : part },
            ),
        );
      }
    }

    // Done once the last notes have rung out (a second, as the player strikes them).
    const lastBeat = Math.max(...[...tune.melody, ...(tune.bass ?? [])].map((event) => event.beat));
    sequence.at(lastBeat * msPerBeat + 1000, () => setPlayingTune(null));
  }

  /** Stop the tune: the notes to come, and those sounding now. */
  function stopTune() {
    sequence.clear();
    stop();
    setPlayingTune(null);
  }

  /**
   * Play the scale from the note at the top, up to that note an octave
   * higher. Pinned, the starting note sounds at the base tone, and the rest
   * keep their spacing from it.
   */
  function playScale() {
    sequence.clear();
    const playOctave = octaveFor(octave, { shift: false, down: false });

    // Our diatonic scale, if it's picked out; otherwise every note, in turn.
    const scale = diatonicScale
      ? diatonicScale.map(({ note, cents }) => ({ ...note, cents: cents + startNote.cents }))
      : scaleFrom(aroundOctave, startIndex);

    // Pinned, from the base tone; with anchor=1, from wherever the scale's first note is above
    // the note at the base tone.
    const startShift = hasAnchor ? aboveTop(startNote.cents) - startNote.cents : isPinned ? -startNote.cents : 0;

    scale.forEach((note, index) =>
      sequence.at(
        index * SCALE_NOTE_MS,
        () =>
          void play(frequencyFor(note.cents + startShift, playOctave, tone.baseFrequency), {
            id: note.id,
            text: `Playing the scale from ${startNote.label}: ${note.label}`,
          }),
      ),
    );
  }

  // Played in the reader's shared tone, relative to its base frequency.
  function playNote(note: CircleNote, modifiers: Modifiers) {
    const playOctave = octaveFor(octave, modifiers);

    // With anchor=1, the note at the top sounds at the base tone, and the rest above it.
    const cents = hasAnchor ? aboveTop(note.cents) : note.cents;
    void play(frequencyFor(cents, playOctave, tone.baseFrequency), {
      id: note.id,
      text: `Playing ${note.label} (${spokenDistance(formatDistance(cents, units))}), ${OCTAVE_NAMES[playOctave].toLowerCase()} octave`,
    });
  }

  return (
    <div className="demo scale-generator">
      <DemoHeader title={title}>
        {/* Compact, in the header: which octave notes play in. */}
        <div
          className="demo-segmented demo-segmented-compact"
          role="group"
          aria-label="Play notes in octave"
          aria-description={OCTAVE_SHORTCUTS}
          title={OCTAVE_SHORTCUTS}
        >
          {([-1, 0, 1] as OctaveChoice[]).map((choice) => (
            <button
              key={choice}
              type="button"
              className={overridden === choice ? 'is-overridden' : undefined}
              aria-pressed={octave === choice}
              onClick={() => setOctave(choice)}
            >
              {OCTAVE_NAMES[choice]}
            </button>
          ))}
        </div>
      </DemoHeader>

      {/* A step-through, if captioned: one step per note added. */}
      {captions && !isFixed && (
        <StepControls
          step={size - startSize}
          stepCount={maxSize - startSize + 1}
          caption={scaleStepCaption(captions, startSize, size - startSize)}
          onStep={(next) => (next > size - startSize ? grow() : shrink())}
        />
      )}

      {/* Otherwise size buttons, except on a fixed-size circle, which is a diagram. */}
      {!captions && !isFixed && (
        <div className="demo-toolbar scale-generator-toolbar">
          <div className="demo-stepper" role="group" aria-label="Scale size">
            <button type="button" aria-label="Remove the last note" disabled={size <= MIN_SIZE} onClick={shrink}>
              −
            </button>
            <output aria-live="polite">
              {size} {size === 1 ? 'note' : 'notes'}
            </output>
            <button
              type="button"
              aria-label="Add a fifth above the last note"
              disabled={size >= maxSize}
              onClick={grow}
            >
              +
            </button>
          </div>
        </div>
      )}

      {/* A button for each piece; starting one stops any other. */}
      {tunes.length > 0 && !hasModes && (
        <div className="demo-toolbar scale-generator-modes">
          {tunes.map((tune) => (
            <button
              key={tune.name}
              type="button"
              className="scale-generator-play"
              aria-pressed={playingTune === tune.name}
              onClick={() => playTune(tune)}
            >
              ▶ {tune.name}
            </button>
          ))}
          <button type="button" className="scale-generator-play" disabled={!playingTune} onClick={stopTune}>
            ■ Stop
          </button>
        </div>
      )}

      {/* Modes: which note the scale starts on, and a button to hear it from there. */}
      {hasModes && (
        <div className="demo-toolbar scale-generator-modes">
          {/* With anchor=1: which chromatic note sounds at the base tone, at the top, apart from
              which note the diatonic scale starts on. */}
          {hasAnchor && !isAnchorFixed && (
            <NoteStepper
              label="Chromatic base note"
              previous={noteAt(-1, anchorIndex)}
              current={aroundOctave[anchorIndex]}
              next={noteAt(1, anchorIndex)}
              onStep={shiftAnchor}
              describe={(note) => `Make ${note.label} the chromatic base note`}
            />
          )}
          {hasAnchor && (
            <NoteStepper
              label="Diatonic scale starting note"
              previous={noteAt(-1)}
              current={aroundOctave[startIndex]}
              next={noteAt(1)}
              onStep={shiftDiatonic}
              describe={(note) => `Start on ${note.label}`}
            />
          )}
          {/* The diatonic scale picked from the note at the top, the circle turning: that note
              is the chromatic base note, sounding at the base tone. */}
          {!hasAnchor && hasDiatonic && turns && (
            <NoteStepper
              label="Chromatic base note"
              previous={noteAt(-1)}
              current={aroundOctave[startIndex]}
              next={noteAt(1)}
              onStep={shiftStart}
              describe={(note) => `Make ${note.label} the chromatic base note`}
            />
          )}
          {/* The diatonic scale picked from a still circle: the scale moves round it, transposed. */}
          {!hasAnchor && hasDiatonic && !turns && (
            <NoteStepper
              label="Diatonic scale starting note"
              previous={noteAt(-1)}
              current={aroundOctave[startIndex]}
              next={noteAt(1)}
              onStep={shiftStart}
              describe={(note) => `Start on ${note.label}`}
            />
          )}
          {/* Any other scale: the note it starts on, the circle turning to put it at the top, or
              its root, round a still circle. */}
          {!hasAnchor && !hasDiatonic && (
            <NoteStepper
              label={turns ? 'Starting note' : 'Root note'}
              previous={noteAt(-1)}
              current={aroundOctave[startIndex]}
              next={noteAt(1)}
              onStep={shiftStart}
              describe={(note) => `Start on ${note.label}`}
            />
          )}
          {hasScaleButton && (
            <button type="button" className="scale-generator-play" onClick={playScale}>
              {/* Says which note it starts on, and announces it when that changes. */}▶ Play the scale from{' '}
              <span aria-live="polite">
                <MathText text={aroundOctave[startIndex].label} />
              </span>
            </button>
          )}

          {/* Any pieces to play, beside the scale. Without a diatonic scale picked out, each plays
              in the mode from the note at the top, and says so. */}
          {tunes.map((tune) => (
            <button
              key={tune.name}
              type="button"
              className="scale-generator-play"
              aria-pressed={playingTune === tune.name}
              onClick={() => playTune(tune)}
            >
              ▶ {tune.name}
              {!hasDiatonic && (
                <>
                  {' '}
                  from <MathText text={startNote.label} />
                </>
              )}
            </button>
          ))}
          {tunes.length > 0 && (
            <button type="button" className="scale-generator-play" disabled={!playingTune} onClick={stopTune}>
              ■ Stop
            </button>
          )}
        </div>
      )}

      <DemoError error={error} />

      {/* The circle, with the table beside it where there's room, or below. */}
      <div className={`scale-generator-body${isFixed ? ' is-fixed' : ''}`}>
        <div className="scale-generator-circle">
          <OctaveCircle
            notes={notes}
            showGaps={!sliding}
            movingId={sliding ? newest?.id : null}
            move={move}
            extents={reachableNotes}
            rotation={rotation}
            rotates={hasModes && turns}
            playingId={playing?.id}
            playingIds={playing?.ids}
            ringedIds={diatonicScale ? [] : parts.bass?.ids}
            rings={
              diatonicScale
                ? ringPlaces.map((cents, k) => ({
                    key: `degree-${k}`,
                    cents,
                    color: diatonicScale[k].note.color.css,
                    isDashed: k > 0,
                  }))
                : []
            }
            onActivate={playNote}
            label={
              hasAnchor
                ? `Octave circle with ${size} notes, turned to put ${aroundOctave[anchorIndex].label} at the top, at the base tone, with the diatonic scale ringed from ${aroundOctave[startIndex].label}.`
                : hasModes
                  ? `Octave circle with ${size} notes, turned to start on ${aroundOctave[startIndex].label}.`
                  : `Octave circle with ${size} notes, each a fifth above the last, folded into one octave.`
            }
          />
        </div>

        {/* With diatonic=lydian: the diatonic scale picked from the note at the top, and how far
            each of its notes is from the usual (Pythagorean) diatonic scale. */}
        {diatonicScale && <DiatonicScaleTable scale={diatonicScale} />}

        {/* The notes and their cents, newest highlighted, in order around the octave. */}
        {tableKind === 'notes' && (
          <NotesTable size={size} slots={noteSlots} newestId={size > startSize ? settled[size - 1].id : null} />
        )}

        {tableKind === 'gaps' && <GapsTable size={size} />}
      </div>
    </div>
  );
}

/** A perfect fifth, about 702 cents: how far each new note slides. */
const FIFTH_CENTS = ratioToCents(PERFECT_FIFTH);

/** How long a new note takes to slide into place, in milliseconds. */
const SLIDE_MS = 800;

/** The time between notes when playing a scale. */
const SCALE_NOTE_MS = 450;
