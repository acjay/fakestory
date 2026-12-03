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
 */

import { useEffect, useId, useRef, useState } from 'react';

import { ratioToCents } from '../../music/pitch';
import { PERFECT_FIFTH } from '../../music/pitchClasses';
import { DemoError } from '../DemoError';
import { ScrollBox } from '../ScrollBox';
import { DemoHeader } from '../DemoHeader';
import { MathText } from '../MathText';
import { NoteStepper } from '../NoteStepper';
import { StepControls } from '../StepControls';
import { useModifierKeys } from '../useModifierKeys';
import { useNotePlayer } from '../useNotePlayer';
import { useSlide } from '../useSlide';
import { OctaveCircle, type CircleNote, type Modifiers } from '../views/OctaveCircle';
import {
  circleNotes,
  frequencyFor,
  captionsFromParams,
  isFixedFromParams,
  scaleStepCaption,
  noteRows,
  tableFromParams,
  maxSizeFromParams,
  modesFromParams,
  anchorFromParams,
  LYDIAN_STEPS,
  chromaticScaleFrom,
  diatonicFromParams,
  pythagoreanDiatonicCents,
  pinnedFromParams,
  turnsFromParams,
  scaleFrom,
  startIndexFromParams,
  MIN_SIZE,
  OCTAVE_NAMES,
  OCTAVE_SHORTCUTS,
  octaveFor,
  sizeFromParams,
  statisticsTable,
  type OctaveChoice,
} from './model';

import { tunesFromParams, tuneNote, tuneNoteInScale, type Tune } from './tunes';

import '../demo.css';
import './scaleGenerator.css';

export function ScaleGeneratorDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [maxSize] = useState(() => maxSizeFromParams(params));
  const [size, setSize] = useState(() => Math.min(sizeFromParams(params), maxSize));
  const [isFixed] = useState(() => isFixedFromParams(params));
  const [tableKind] = useState(() => tableFromParams(params));

  // With captions, the size buttons become a step-through from the starting size to max.
  const [captions] = useState(() => captionsFromParams(params));
  const [startSize] = useState(size);
  const [octave, setOctave] = useState<OctaveChoice>(0);
  const { tone, playing, parts, error, play, stop } = useNotePlayer();

  // Modes: which note is at the top, and the turn that brings it there. The
  // circle's rotation only ever adds up (or down), so going round past α it
  // keeps turning the same way instead of spinning back.
  const [hasModes] = useState(() => modesFromParams(params));
  const modesId = useId();
  const [isPinned] = useState(() => hasModes && pinnedFromParams(params));
  const aroundOctave = [...circleNotes(size)].sort((a, b) => a.cents - b.cents);
  const [startIndex, setStartIndex] = useState(() => startIndexFromParams(params, aroundOctave));
  const [turn, setTurn] = useState(() => ({ count: 0, from: 0, to: aroundOctave[startIndex]?.cents ?? 0 }));
  const turnProgress = useSlide(turn.count, turn.count > 0, TURN_MS);
  // With turn=0, the circle stays still and only the scale's notes move round it.
  const [turns] = useState(() => turnsFromParams(params));

  // With scale=0, no button to play the scale, e.g. when the demo plays a tune instead.
  const [hasScaleButton] = useState(() => params.get('scale') !== '0');
  const rotation = hasModes && turns ? turn.from + (turn.to - turn.from) * turnProgress : 0;

  // The notes of a scale being played, one after another.
  const scaleTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stopScale = () => scaleTimers.current.splice(0).forEach(clearTimeout);
  useEffect(() => stopScale, []);

  // Pieces in this scale, if the URL names any, to play on the circle, and
  // the one playing, until it ends or is stopped.
  const [tunes] = useState(() => tunesFromParams(params));

  // With diatonic=lydian, our diatonic scale picked from the chromatic notes,
  // from the note at the top.
  const [hasDiatonic] = useState(() => hasModes && diatonicFromParams(params));
  const diatonicScale = hasDiatonic ? chromaticScaleFrom(aroundOctave, startIndex, LYDIAN_STEPS) : null;

  // With anchor=1, the chromatic note at the top (sounding at the base tone) shifts on its own,
  // turning the circle, apart from the diatonic scale's first note, `startIndex`. Where that
  // first note is, in cents counting on round the circle, so its rings slide the short way.
  const [anchor] = useState(() => (hasDiatonic ? anchorFromParams(params) : null));
  const hasAnchor = anchor !== null;

  // With anchor=fixed, the circle stays put: only the diatonic scale moves.
  const isAnchorFixed = anchor === 'fixed';
  const [anchorIndex, setAnchorIndex] = useState(startIndex);
  const [diatonicPlace, setDiatonicPlace] = useState(() => aroundOctave[startIndex]?.cents ?? 0);

  // Its rings, around its notes (the first solid, the rest dashed). Shifting
  // slides each ring from its note in the old scale to its note in the new
  // one, alongside the circle's turn, if it turns. Places are in cents,
  // counting on round the circle rather than wrapping, like the turn.
  const ringTargets = (startCents: number, scale: { cents: number }[]) =>
    scale.slice(0, -1).map((step) => startCents + step.cents);
  const [ringMove, setRingMove] = useState(() => {
    const places = diatonicScale ? ringTargets(aroundOctave[startIndex].cents, diatonicScale) : [];
    return { from: places, to: places };
  });
  const ringPlaces = ringMove.to.map((to, k) => ringMove.from[k] + (to - ringMove.from[k]) * turnProgress);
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
  const landing = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => clearTimeout(landing.current ?? undefined), []);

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
      ? { from: previous.cents, to: slidCents, label: `+${Math.round(FIFTH_CENTS * progress)}¢` }
      : null;

  function grow() {
    clearTimeout(landing.current ?? undefined);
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

    const reduceMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    landing.current = setTimeout(
      () => void play(fromFrequency * PERFECT_FIFTH, { id: to.id, text: `Playing ${to.label}` }),
      reduceMotion ? 600 : SLIDE_MS,
    );
  }

  function shrink() {
    clearTimeout(landing.current ?? undefined);
    setSize(size - 1);
    setShowsMove(false);
  }
  const table = statisticsTable(size);

  // How many rows the notes table holds room for: every note a step-through will reach.
  const noteSlots = captions ? Math.max(maxSize, size) : size;

  // Keep the current size's row in view, scrolling only the table's own box.
  const tableScroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = tableScroll.current;
    const row = box?.querySelector<HTMLElement>('tr.is-current');
    if (box && row) {
      box.scrollTop = Math.max(0, row.offsetTop + row.offsetHeight - box.clientHeight);
    }
  }, [size]);

  const noteAt = (direction: 1 | -1, from = startIndex) =>
    aroundOctave[(from + direction + aroundOctave.length) % aroundOctave.length];

  /** How far round the circle the next note is from one, going one way (in cents, 1 to 1200). */
  const gapTo = (from: number, direction: 1 | -1) => {
    const next = (from + direction + aroundOctave.length) % aroundOctave.length;
    return (direction * (aroundOctave[next].cents - aroundOctave[from].cents) + 1200) % 1200 || 1200;
  };

  /**
   * With anchor=1: turn the circle to put the next chromatic note at the top,
   * at the base tone. The diatonic scale's first note moves on by one too, so
   * the scale stays about where it was on the page while the circle turns
   * under it: its rings slide to their new notes as the circle turns.
   */
  function shiftAnchor(direction: 1 | -1) {
    stopScale();
    const next = (anchorIndex + direction + aroundOctave.length) % aroundOctave.length;
    const diatonic = diatonicStep(direction);

    setAnchorIndex(next);
    setStartIndex(diatonic.start);
    setDiatonicPlace(diatonic.place);
    setTurn({ count: turn.count + 1, from: rotation, to: turn.to + direction * gapTo(anchorIndex, direction) });
    setRingMove({ from: ringPlaces, to: diatonic.rings });
  }

  /**
   * With anchor=1: move the diatonic scale's first note round the circle,
   * which stays still. Its rings slide to their new notes.
   */
  function shiftDiatonic(direction: 1 | -1) {
    stopScale();
    const diatonic = diatonicStep(direction);

    setStartIndex(diatonic.start);
    setDiatonicPlace(diatonic.place);
    setTurn({ count: turn.count + 1, from: rotation, to: turn.to });
    setRingMove({ from: ringPlaces, to: diatonic.rings });
  }

  /** The diatonic scale's first note one note on (or back), where it is round the circle, and its rings' places. */
  function diatonicStep(direction: 1 | -1) {
    const start = (startIndex + direction + aroundOctave.length) % aroundOctave.length;
    const place = diatonicPlace + direction * gapTo(startIndex, direction);
    return { start, place, rings: ringTargets(place, chromaticScaleFrom(aroundOctave, start, LYDIAN_STEPS)) };
  }

  /** With anchor=1, cents above the note at the top: where a note sounds, the top at the base tone. */
  const aboveTop = (cents: number) => (((cents - aroundOctave[anchorIndex].cents) % 1200) + 1200) % 1200;

  /**
   * Turn the circle one note on (+1, clockwise, up) or back (-1), and sound
   * the note now at the top. Pinned, it would always sound the same, so it
   * doesn't.
   */
  function shiftStart(direction: 1 | -1) {
    stopScale();
    const count = aroundOctave.length;
    const next = (startIndex + direction + count) % count;
    const gap = (direction * (aroundOctave[next].cents - aroundOctave[startIndex].cents) + 1200) % 1200 || 1200;

    setStartIndex(next);
    setTurn({ count: turn.count + 1, from: rotation, to: turn.to + direction * gap });
    if (hasDiatonic) {
      const nextScale = chromaticScaleFrom(aroundOctave, next, LYDIAN_STEPS);
      setRingMove({ from: ringPlaces, to: ringTargets(turn.to + direction * gap, nextScale) });
    }
    if (!isPinned) {
      playNote(aroundOctave[next], { shift: false, down: false });
    }
  }

  /**
   * Play the tune: each dyad (or note) at its beat, at the pitch of the
   * piece's key, with its notes lit up on the circle while they sound.
   */
  function playTune(tune: Tune) {
    stopScale();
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
        // its usual pitch, so you hear how the tuning around it changes.
        const notes = event.notes.flatMap(
          (name) =>
            (diatonicScale && tune.keyDegree !== undefined
              ? tuneNoteInScale(name, diatonicScale, NORMAL_DIATONIC, tune.keyDegree, {
                  transposedFrom: turns ? null : aroundOctave[startIndex].cents,
                })
              : tuneNote(name, aroundOctave)) ?? [],
        );
        const sound = () =>
          void play(
            notes.map(({ cents }) => tune.tonicFrequency * 2 ** (cents / 1200 + playOctave)),
            {
              id: notes.map(({ note }) => note.id).join(' '),
              ids: notes.map(({ note }) => note.id),
              text: `Playing ${tune.name}`,
            },
            { part: part === 'melody' ? undefined : part },
          );

        // The first notes right away, from the click, so browsers allow the sound.
        if (event.beat === 0) {
          sound();
        } else {
          scaleTimers.current.push(setTimeout(sound, event.beat * msPerBeat));
        }
      }
    }

    // Done once the last notes have rung out (a second, as the player strikes them).
    const lastBeat = Math.max(...[...tune.melody, ...(tune.bass ?? [])].map((event) => event.beat));
    scaleTimers.current.push(setTimeout(() => setPlayingTune(null), lastBeat * msPerBeat + 1000));
  }

  /** Stop the tune: the notes to come, and those sounding now. */
  function stopTune() {
    stopScale();
    stop();
    setPlayingTune(null);
  }

  /**
   * Play the scale from the note at the top, up to that note an octave
   * higher. Pinned, the starting note sounds at the base tone, and the rest
   * keep their spacing from it.
   */
  function playScale() {
    stopScale();
    const playOctave = octaveFor(octave, { shift: false, down: false });
    const shift = isPinned ? aroundOctave[startIndex].cents : 0;

    // Our diatonic scale, if it's picked out; otherwise every note, in turn.
    const notes = diatonicScale
      ? diatonicScale.map(({ note, cents }) => ({ ...note, cents: cents + aroundOctave[startIndex].cents }))
      : scaleFrom(aroundOctave, startIndex);

    // With anchor=1, from wherever the scale's first note is above the note at the base tone.
    const startShift = hasAnchor ? aboveTop(aroundOctave[startIndex].cents) - aroundOctave[startIndex].cents : -shift;

    notes.forEach((note, index) => {
      const sound = () =>
        void play(frequencyFor(note.cents + startShift, playOctave, tone.baseFrequency), {
          id: note.id,
          text: `Playing the scale from ${aroundOctave[startIndex].label}: ${note.label}`,
        });

      // The first note right away, from the click, so browsers allow the sound.
      if (index === 0) {
        sound();
      } else {
        scaleTimers.current.push(setTimeout(sound, index * SCALE_NOTE_MS));
      }
    });
  }

  // Played in the reader's shared tone, relative to its base frequency.
  function playNote(note: CircleNote, modifiers: Modifiers) {
    const playOctave = octaveFor(octave, modifiers);

    // With anchor=1, the note at the top sounds at the base tone, and the rest above it.
    const cents = hasAnchor ? aboveTop(note.cents) : note.cents;
    void play(frequencyFor(cents, playOctave, tone.baseFrequency), {
      id: note.id,
      text: `Playing ${note.label} (${Math.round(cents)}¢), ${OCTAVE_NAMES[playOctave].toLowerCase()} octave`,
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
          {!hasAnchor && !hasDiatonic && (
            <div className="demo-stepper" role="group" aria-labelledby={`${modesId}-label`}>
              <span id={`${modesId}-label`} className="scale-generator-modes-label">
                {turns ? 'Shift start note' : 'Shift root note'}
              </span>
              {/* Each names the note it would put at the top. */}
              <button type="button" aria-label={`Start on ${noteAt(-1).label}`} onClick={() => shiftStart(-1)}>
                ← <MathText text={noteAt(-1).label} />
              </button>
              <button type="button" aria-label={`Start on ${noteAt(1).label}`} onClick={() => shiftStart(1)}>
                <MathText text={noteAt(1).label} /> →
              </button>
            </div>
          )}
          {hasScaleButton && (
            <button type="button" className="scale-generator-play" onClick={playScale}>
              {/* Says which note it starts on, and announces it when that changes. */}▶ Play the scale from{' '}
              <span aria-live="polite">
                <MathText text={aroundOctave[startIndex].label} />
              </span>
            </button>
          )}

          {/* Any pieces to play, beside the scale. */}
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
        {diatonicScale && (
          <div className="scale-generator-statistics is-notes">
            <div className="demo-panel-head demo-rows-head">
              <strong>The scale</strong>
              <span>in cents</span>
            </div>
            <ScrollBox className="scale-generator-table-scroll">
              <table className="scale-generator-table scale-generator-notes">
                <thead>
                  <tr>
                    <th scope="col">Note</th>
                    <th scope="col">Gap from start</th>
                    <th
                      scope="col"
                      className="scale-offset-head"
                      title="How much higher (+) or lower (−) each note is than in Pythagorean tuning"
                    >
                      ±
                    </th>
                    <th scope="col">Gap from previous</th>
                    <th
                      scope="col"
                      className="scale-offset-head"
                      title="How much wider (+) or narrower (−) each gap is than in Pythagorean tuning"
                    >
                      ±
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {diatonicScale.map(({ note, cents }, index) => {
                    const gap = index === 0 ? null : cents - diatonicScale[index - 1].cents;
                    const difference = Math.round(cents - NORMAL_DIATONIC[index]);
                    const noteName = (
                      <th scope="row">
                        <span className="scale-note-swatch" style={{ background: note.color.css }} aria-hidden="true" />
                        <MathText text={note.label} />
                      </th>
                    );

                    // Each gap, from the start and from the note before, with how far it is from
                    // Pythagorean tuning beside it, where it differs.
                    const pythagoreanGap = index === 0 ? 0 : NORMAL_DIATONIC[index] - NORMAL_DIATONIC[index - 1];
                    const gapDifference = gap === null ? 0 : Math.round(gap - pythagoreanGap);
                    return (
                      <tr key={index}>
                        {noteName}
                        <td className="scale-gap">{Math.round(cents)}</td>
                        <Offset
                          cents={difference}
                          title={`The ${ordinal(index + 1)} note is now ${Math.abs(difference)} cents ${difference < 0 ? 'lower' : 'higher'} than in Pythagorean tuning`}
                        />
                        <td className="scale-gap">{gap === null ? '–' : Math.round(gap)}</td>
                        <Offset
                          cents={gapDifference}
                          title={`The gap between the ${ordinal(index)} and ${ordinal(index + 1)} note is now ${Math.abs(gapDifference)} cents ${gapDifference < 0 ? 'narrower' : 'wider'} than in Pythagorean tuning`}
                        />
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </ScrollBox>
            <p className="scale-generator-note">
              ±: how far each differs from Pythagorean tuning, our original diatonic scale.
            </p>
          </div>
        )}

        {/* The notes and their cents, newest highlighted, in order around the octave. */}
        {tableKind === 'notes' && (
          <div className="scale-generator-statistics is-notes">
            <div className="demo-panel-head demo-rows-head">
              <strong>The notes</strong>
              <span>in cents</span>
            </div>

            {/* Side by side in two halves past 7 notes, to save height. */}
            <div className="scale-notes-columns">
              {notesColumns(noteRows(size), noteSlots).map((column, index) => (
                <div key={index} className="scale-notes-column">
                  <ScrollBox className="scale-generator-table-scroll">
                    <table className="scale-generator-table scale-generator-notes">
                      <thead>
                        <tr>
                          <th scope="col">Note</th>
                          <th scope="col">Cents</th>
                        </tr>
                      </thead>
                      <tbody>
                        {column.rows.map((row) => {
                          const isNewest = size > startSize && row.id === settled[size - 1].id;
                          return (
                            <tr
                              key={row.id}
                              className={isNewest ? 'is-current' : undefined}
                              aria-current={isNewest || undefined}
                            >
                              <th scope="row">
                                <span
                                  className="scale-note-swatch"
                                  style={{ background: row.color.css }}
                                  aria-hidden="true"
                                />
                                <MathText text={row.name} />
                              </th>
                              <td>{Math.round(row.cents)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </ScrollBox>

                  {/* In a step-through, room below for the notes still to come, so the demo (and
                      the page under it) doesn't grow as they're added. Invisible rows the same size. */}
                  {column.toCome > 0 && (
                    <table
                      className="scale-generator-table scale-generator-notes scale-notes-to-come"
                      aria-hidden="true"
                    >
                      <tbody>
                        {Array.from({ length: column.toCome }, (_, i) => (
                          <tr key={i}>
                            <th scope="row">
                              <span className="scale-note-swatch" />
                              &nbsp;
                            </th>
                            <td>&nbsp;</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tableKind === 'gaps' && (
          <div className="scale-generator-statistics">
            <div className="demo-panel-head demo-rows-head">
              <strong>Gaps by scale size</strong>
              <span>in cents</span>
            </div>

            {/* Scrolls on its own once there are more sizes than fit beside the circle. */}
            <ScrollBox className="scale-generator-table-scroll" ref={tableScroll}>
              <table className="scale-generator-table">
                <thead>
                  <tr>
                    <th scope="col">Notes</th>
                    <th scope="col">Biggest gap</th>
                    <th scope="col">Smallest gap</th>
                    <th scope="col">Gap sizes</th>
                    <th scope="col">Std. dev.</th>
                  </tr>
                </thead>
                <tbody>
                  {table.map(({ size: rowSize, statistics }) => (
                    <tr
                      key={rowSize}
                      className={rowSize === size ? 'is-current' : undefined}
                      aria-current={rowSize === size || undefined}
                    >
                      <th scope="row">{rowSize}</th>
                      <td>{Math.round(statistics.biggest)}</td>
                      <td>{Math.round(statistics.smallest)}</td>
                      <td>{statistics.sizes}</td>
                      <td>{statistics.sizes > 1 ? Math.round(statistics.standardDeviation) : '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollBox>
          </div>
        )}
      </div>
    </div>
  );
}

/** A perfect fifth, about 702 cents: how far each new note slides. */
const FIFTH_CENTS = ratioToCents(PERFECT_FIFTH);

/** How long a new note takes to slide into place, in milliseconds. */
const SLIDE_MS = 800;

/** How long the circle takes to turn to the next starting note. */
const TURN_MS = 600;

/** The time between notes when playing a scale. */
const SCALE_NOTE_MS = 450;

/** Past this many notes, the notes table splits into two halves side by side. */
const MAX_NOTES_IN_ONE_COLUMN = 7;

/**
 * The notes table's rows, as one column or two halves (the first half
 * longer), and how many empty rows each needs below to fill `slots`.
 */
function notesColumns<T>(rows: T[], slots: number): { rows: T[]; toCome: number }[] {
  const columnCount = slots > MAX_NOTES_IN_ONE_COLUMN ? 2 : 1;
  const perColumn = Math.ceil(slots / columnCount);

  return Array.from({ length: columnCount }, (_, index) => {
    const columnRows = rows.slice(index * perColumn, (index + 1) * perColumn);
    return { rows: columnRows, toCome: perColumn - columnRows.length };
  });
}

/** A difference in cents with its sign, e.g. "+23", "−23" or "0". */
function signed(cents: number): string {
  return cents > 0 ? `+${cents}` : cents < 0 ? `−${-cents}` : '0';
}

/**
 * The cell beside a number in the table: how far it is from Pythagorean
 * tuning, e.g. "−23", or empty if it isn't, in its own column so the
 * differences line up.
 */
function Offset({ cents, title }: { cents: number; title: string }) {
  if (cents === 0) {
    return <td className="scale-offset" />;
  }
  return (
    <td className="scale-offset is-off" title={title}>
      {signed(cents)}
    </td>
  );
}

/** 1 → "1st", 2 → "2nd", 3 → "3rd", 4 → "4th": the scale's notes, up to the 8th. */
function ordinal(n: number): string {
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n] ?? 'th'}`;
}

/** The usual diatonic scale, in cents above its first note, to compare with. */
const NORMAL_DIATONIC = pythagoreanDiatonicCents();
