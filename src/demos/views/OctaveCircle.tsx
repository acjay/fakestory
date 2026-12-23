/**
 * The octave circle: pitch classes placed around a circle by their cents
 * above α (at the top), so the octave wraps around on itself. Shared by the
 * demos that show how notes divide the octave.
 *
 * The circle can also turn (`rotation`), to put another note at the top,
 * e.g. to show a scale's modes: the notes keep their places relative to
 * each other, and their labels stay upright.
 *
 * Notes are buttons (click, tap, or focus and press Enter/Space), drawn in
 * their pitch colors. Modifier keys are passed along, so demos can offer
 * shortcuts like Shift for an octave up.
 */

import { useId, type KeyboardEvent, type MouseEvent } from 'react';

import type { PitchColor } from '../../music/colors';
import { NoteLabel, NoteLetterTitle } from './NoteLabel';
import { CENTS_PER_OCTAVE } from '../../music/pitch';
import { formatDistance, spokenDistance, type PitchUnits } from '../../music/pitchDistances';
import { usePitchUnits } from '../../pitchUnits';

// The shared demo styles first, so this view's own come after them.
import '../demo.css';
import './OctaveCircle.css';

export type CircleNote = {
  id: string;
  label: string;
  cents: number;
  color: PitchColor;
};

export type Modifiers = { shift: boolean; down: boolean };

type Props = {
  notes: CircleNote[];

  /** Label each gap between neighboring notes with its size in cents. */
  showGaps?: boolean;

  /** The note currently sounding, if any, drawn highlighted. */
  playingId?: string | null;

  /** Or several, for a chord. */
  playingIds?: string[];

  /**
   * Notes sounding in a second part, e.g. a tune's bass under its melody:
   * ringed in their color, rather than highlighted.
   */
  ringedIds?: string[];

  /**
   * Rings drawn on their own, not tied to a note: at any place on the circle
   * (in cents, before the circle's turn), so a demo can slide them, e.g. a
   * scale's notes moving around the chromatic notes. Each in a color, solid
   * or dashed. With `noteId`, a ring goes around that note wherever it's
   * drawn instead (on an inner ring, if it's crowded there), and `outset`
   * draws it wider, so two rings on one note both show.
   */
  rings?: { key: string; cents: number; color: string; isDashed?: boolean; noteId?: string; outset?: number }[];

  /**
   * A note sliding into place: drawn on the outer ring, on top of the notes
   * it passes, and left out of gap labels and ring placement until it lands.
   */
  movingId?: string | null;

  /**
   * An arc inside the ring from one place to another (in cents, which may
   * run past 1200 or below 0), labeled with the interval: how the newest
   * note got there. Clockwise, or counterclockwise if `to` is below `from`,
   * for an interval down. `to` can be partway, while that note slides.
   */
  move?: { from: number; to: number; label: string } | null;

  onActivate?: (note: CircleNote, modifiers: Modifiers) => void;

  /** Describes the whole circle for screen readers. */
  label: string;

  /**
   * Other sets of notes the circle will show, e.g. a step-through's later
   * steps. The view is sized to fit them all, so it doesn't change height
   * (moving what's below it) as notes come and go.
   */
  extents?: CircleNote[][];

  /** How far the circle has turned, as the cents now at the top. Default 0, α at the top. */
  rotation?: number;

  /** Whether the circle turns, so the view is sized for notes at any angle. */
  rotates?: boolean;

  /**
   * Names drawn outside the ring, each at a place on the circle (in cents),
   * apart from the notes, so a demo can float them from one note to
   * another, e.g. letter names finding their notes. A name too close to
   * the one before it (e.g. a comma apart) goes on a row farther out.
   */
  names?: { key: string; text: string; cents: number }[];

  /**
   * How many rows of names to leave room for outside the ring, even while
   * there are fewer, so the view keeps its height. Default: one if there are names.
   */
  nameRows?: number;

  /**
   * Push names wider than a letter (e.g. "F♯/G♭") out sideways, so they clear
   * their notes beside the ring, and widen the view to fit them.
   */
  wideNames?: boolean;
};

const SIZE = 400;
const CENTER = SIZE / 2;
const RADIUS = 140;
const PADDING = 24;

/** Past this many notes, gap labels would crowd; the demos show gaps another way. */
const MAX_GAP_LABELS = 24;

/** Where the move arc runs: inside the ring, clear of the notes. */
const MOVE_RADIUS = RADIUS - 44;

/** Shorter than this, the move arc isn't drawn yet (it's the start of a slide). */
const MIN_MOVE_CENTS = 20;

/** Gaps smaller than this alternate between two label rings so they don't overlap. */
const NARROW_GAP_CENTS = 60;

export function OctaveCircle({
  notes,
  showGaps = true,
  playingId = null,
  playingIds = [],
  ringedIds = [],
  rings = [],
  movingId = null,
  move = null,
  onActivate,
  label,
  extents = [],
  rotation = 0,
  rotates = false,
  names = [],
  nameRows = names.length > 0 ? 1 : 0,
  wideNames = false,
}: Props) {
  // Where a pitch sits on the circle as it's turned now.
  const at = (cents: number, radius: number) => position(cents - rotation, radius);

  // An id for the move arc's arrowhead, unique to this circle (useId's colons aren't valid in url()).
  const arrowId = `octave-circle-arrow-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  const moving = notes.find((note) => note.id === movingId) ?? null;
  const sorted = notes.filter((note) => note !== moving).sort((a, b) => a.cents - b.cents);

  const markRadius = markRadiusFor(sorted.length);
  const fontSize = Math.max(10, Math.min(16, markRadius * 0.85));

  const activate = (note: CircleNote, event: MouseEvent | KeyboardEvent) =>
    onActivate?.(note, { shift: event.shiftKey, down: event.ctrlKey || event.metaKey });

  // Notes closer than a mark's width (e.g. a comma apart) would overlap, so
  // each note goes on the first ring, outermost first, where it clears the
  // last note placed there. Inner rings sit at the same angle, joined to
  // the circle by a short line.
  const ringRadii = [RADIUS, RADIUS - 2 * markRadius - 6, RADIUS - 4 * markRadius - 12];
  const lastOnRing: (number | null)[] = ringRadii.map(() => null);
  const firstOnRing: (number | null)[] = ringRadii.map(() => null);
  const ringOf = new Map<string, number>();
  for (const note of sorted) {
    // Check the previous note on the ring, and the first one, an octave
    // around (where the circle closes, back at α).
    const clears = (ring: number) => {
      const arc = (cents: number | null) =>
        cents === null ? Infinity : (Math.abs(cents) / CENTS_PER_OCTAVE) * 2 * Math.PI * ringRadii[ring];
      const last = lastOnRing[ring];
      const first = firstOnRing[ring];
      const minimum = 2 * markRadius + 2;
      return (
        arc(last === null ? null : note.cents - last) >= minimum &&
        arc(first === null ? null : first + CENTS_PER_OCTAVE - note.cents) >= minimum
      );
    };
    const ring = ringRadii.findIndex((_, i) => clears(i));
    const chosen = ring === -1 ? ringRadii.length - 1 : ring;
    ringOf.set(note.id, chosen);
    lastOnRing[chosen] = note.cents;
    firstOnRing[chosen] ??= note.cents;
  }

  const units = usePitchUnits();
  const gapLabels = showGaps ? gapLabelsFor(sorted, markRadius, rotation, units) : [];

  // Only as tall as what's drawn (for these notes and any others it will show),
  // so there's no empty band above or below. The width stays the same, so the
  // circle is drawn at the same scale in every demo.
  const [top, bottom] = verticalExtent([notes, ...extents], showGaps, rotates, nameRows);
  const nameRowOf = nameRowsFor(names, RADIUS + markRadius + NAME_OFFSET);
  // With wideNames, names wider than a letter are pushed out sideways, and the
  // view widens by as much, so they don't clip.
  const overhang = (text: string) => (wideNames ? nameOverhang(text) : 0);
  const widest = Math.max(0, ...names.map((name) => overhang(name.text)));
  const sidePadding = PADDING + widest;

  return (
    // Padded sideways so the outer ring of gap labels never clips.
    <svg
      className="octave-circle"
      viewBox={`${-sidePadding} ${top} ${SIZE + 2 * sidePadding} ${bottom - top}`}
      role="group"
      aria-label={label}
    >
      <defs>
        <marker id={arrowId} markerWidth="9" markerHeight="7" refX="9" refY="3.5" orient="auto">
          <polygon points="0 0, 9 3.5, 0 7" className="octave-circle-move-arrowhead" />
        </marker>
      </defs>

      <circle className="octave-circle-ring" cx={CENTER} cy={CENTER} r={RADIUS} />

      {/* How the newest note got here: an arc inside the ring, clockwise. */}
      {move && Math.abs(move.to - move.from) >= MIN_MOVE_CENTS && (
        <g aria-hidden="true">
          <path
            className="octave-circle-move"
            d={arcPath(move.from - rotation, move.to - rotation, MOVE_RADIUS)}
            markerEnd={`url(#${arrowId})`}
          />
          <text
            className="octave-circle-move-label"
            x={at((move.from + move.to) / 2, MOVE_RADIUS - 22)[0]}
            y={at((move.from + move.to) / 2, MOVE_RADIUS - 22)[1]}
          >
            {move.label}
          </text>
        </g>
      )}

      {/* Gap labels, between each note and the next one around the circle. */}
      {gapLabels.map((gapLabel) => (
        <text key={gapLabel.key} className="octave-circle-gap" x={gapLabel.x} y={gapLabel.y} aria-hidden="true">
          {gapLabel.text}
        </text>
      ))}

      {/* Names outside the ring, wherever they are on their way round it. */}
      {names.map((name) => {
        const radius = RADIUS + markRadius + NAME_OFFSET + NAME_ROW_SPACING * nameRowOf(name.key);
        const [x, y] = at(name.cents, radius);
        const sideways = ((x - CENTER) / radius) * overhang(name.text);
        return (
          <text key={name.key} className="octave-circle-name" x={x + sideways} y={y} aria-hidden="true">
            {name.text}
          </text>
        );
      })}

      {/* Free rings, under the notes, which they surround. */}
      {rings.map((ring) => {
        const note = ring.noteId ? notes.find((each) => each.id === ring.noteId) : undefined;
        const [x, y] = note ? at(note.cents, ringRadii[ringOf.get(note.id) ?? 0]) : at(ring.cents, RADIUS);
        return (
          <circle
            key={ring.key}
            className={`octave-circle-ring-sounding${ring.isDashed ? ' is-dashed' : ''}`}
            cx={x}
            cy={y}
            r={markRadius + 7 + (ring.outset ?? 0)}
            stroke={ring.color}
            aria-hidden="true"
          />
        );
      })}

      {/* The notes, with any sliding note drawn last, over the ones it passes. */}
      {[...sorted, ...(moving ? [moving] : [])].map((note) => {
        const ring = ringOf.get(note.id) ?? 0;
        const isInward = ring > 0;
        const [x, y] = at(note.cents, ringRadii[ring]);
        const [ringX, ringY] = at(note.cents, RADIUS);
        const isPlaying = note.id === playingId || playingIds.includes(note.id);
        const name = `${note.label}, ${spokenDistance(formatDistance(note.cents, units))}`;

        return (
          <g
            key={note.id}
            className={`octave-circle-note${isPlaying ? ' octave-circle-note-playing' : ''}`}
            role="button"
            tabIndex={0}
            aria-label={name}
            aria-pressed={isPlaying}
            onClick={(event) => activate(note, event)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                activate(note, event);
              }
            }}
          >
            <NoteLetterTitle name={note.label} />
            {isInward && <line className="octave-circle-tick" x1={ringX} y1={ringY} x2={x} y2={y} />}
            {/* A ring pulsing out from the note while it sounds. */}
            {isPlaying && <circle className="note-pulse" cx={x} cy={y} r={markRadius} stroke={note.color.css} />}
            {/* Sounding in a second part: a ring around the note. */}
            {ringedIds.includes(note.id) && (
              <circle
                className="octave-circle-ring-sounding"
                cx={x}
                cy={y}
                r={markRadius + 7}
                stroke={note.color.css}
              />
            )}
            <circle className="octave-circle-focus" cx={x} cy={y} r={markRadius + 4} />
            <circle cx={x} cy={y} r={markRadius} fill={note.color.css} />
            <NoteLabel
              name={note.label}
              x={x}
              y={y}
              fill={note.color.text}
              fontSize={fontSize}
              className="octave-circle-label"
            />
          </g>
        );
      })}
    </svg>
  );
}

/** Where a pitch sits: α at the top, going clockwise. */
function position(cents: number, radius: number): [number, number] {
  const angle = (cents / CENTS_PER_OCTAVE) * 2 * Math.PI - Math.PI / 2;
  return [CENTER + radius * Math.cos(angle), CENTER + radius * Math.sin(angle)];
}

/** An SVG arc from one place on the circle to another: clockwise going up, counterclockwise going down. */
function arcPath(fromCents: number, toCents: number, radius: number): string {
  const [x1, y1] = position(fromCents, radius);
  const [x2, y2] = position(toCents, radius);
  const isLarge = Math.abs(toCents - fromCents) > CENTS_PER_OCTAVE / 2 ? 1 : 0;
  const isClockwise = toCents >= fromCents ? 1 : 0;
  return `M ${x1} ${y1} A ${radius} ${radius} 0 ${isLarge} ${isClockwise} ${x2} ${y2}`;
}

/** Smaller marks as the circle fills up, within readable bounds. */
function markRadiusFor(count: number): number {
  return Math.max(10, Math.min(20, (Math.PI * RADIUS) / Math.max(1, count) / 1.25));
}

/**
 * The gap labels for a set of notes in order: one between each note and the
 * next around the circle, alternating between two rings for runs of narrow
 * gaps so they don't overlap. None for a single note, or too many to read.
 */
function gapLabelsFor(
  sorted: CircleNote[],
  markRadius: number,
  rotation = 0,
  units: PitchUnits = 'cents',
): { key: string; x: number; y: number; text: string }[] {
  if (sorted.length < 2 || sorted.length > MAX_GAP_LABELS) {
    return [];
  }

  let narrowRun = 0;
  return sorted.map((note, i) => {
    const next = sorted[(i + 1) % sorted.length];
    const gap = (next.cents - note.cents + CENTS_PER_OCTAVE) % CENTS_PER_OCTAVE || CENTS_PER_OCTAVE;

    narrowRun = gap < NARROW_GAP_CENTS ? narrowRun + 1 : 0;
    const ring = RADIUS + markRadius + (narrowRun % 2 === 0 ? 16 : 32);
    const [x, y] = position(note.cents + gap / 2 - rotation, ring);
    return { key: `gap-${note.id}`, x, y, text: formatDistance(gap, units, { signed: true }) };
  });
}

/** Room above and below things that are drawn, for focus rings and a little air. */
const MARGIN = 10;

/** Half the height of a gap label, at its 12px text. */
const GAP_LABEL_HALF_HEIGHT = 8;

/** How far names sit outside the notes' marks, to their middles. */
const NAME_OFFSET = 18;

/** Half the height of a name, at its 20px text. */
const NAME_HALF_HEIGHT = 12;

/** About how wide a name's letters and other characters (♯, ♭, /) are, at its 20px bold text. */
const NAME_LETTER_WIDTH = 13;
const NAME_SIGN_WIDTH = 8;

/**
 * How much wider than a single letter a name is on each side: how far to push
 * it out sideways, beside the ring, so it clears its note. 0 for one letter.
 */
function nameOverhang(text: string): number {
  const letters = text.match(/[A-Za-z]/g)?.length ?? 0;
  const width = letters * NAME_LETTER_WIDTH + ([...text].length - letters) * NAME_SIGN_WIDTH;
  return Math.max(0, (width - NAME_LETTER_WIDTH) / 2);
}

/** How far apart rows of names are, from one row's middle to the next. */
const NAME_ROW_SPACING = 24;

/** Names closer than this along their row, in pixels, would run into each other. */
const NAME_MIN_ARC = 44;

/**
 * Which row each name goes on, by its key: going round from α, the first
 * row, from the inside out, where it clears the last name placed there (and
 * the first, an octave round, where the circle closes).
 */
function nameRowsFor(names: { key: string; cents: number }[], innerRadius: number): (key: string) => number {
  const rowOf = new Map<string, number>();
  const last: number[] = [];
  const first: number[] = [];

  for (const name of [...names].sort((a, b) => a.cents - b.cents)) {
    const arc = (cents: number, row: number) =>
      (cents / CENTS_PER_OCTAVE) * 2 * Math.PI * (innerRadius + NAME_ROW_SPACING * row);
    const clears = (row: number) =>
      last[row] === undefined ||
      (arc(name.cents - last[row], row) >= NAME_MIN_ARC &&
        arc(first[row] + CENTS_PER_OCTAVE - name.cents, row) >= NAME_MIN_ARC);

    let row = 0;
    while (!clears(row)) {
      row++;
    }
    rowOf.set(name.key, row);
    last[row] = name.cents;
    first[row] ??= name.cents;
  }

  return (key) => rowOf.get(key) ?? 0;
}

/**
 * The top and bottom of everything the circle draws for any of these sets of
 * notes: the ring itself, each note's mark, the gap labels, and room for
 * names anywhere around it. A circle that turns is measured at every angle
 * it can pass through.
 */
function verticalExtent(
  noteSets: CircleNote[][],
  showGaps: boolean,
  rotates: boolean,
  nameRows: number,
): [number, number] {
  let top = CENTER - RADIUS;
  let bottom = CENTER + RADIUS;

  const rotations = rotates ? Array.from({ length: 120 }, (_, i) => i * 10) : [0];
  for (const [notes, rotation] of noteSets.flatMap((set) => rotations.map((r) => [set, r] as const))) {
    const sorted = [...notes].sort((a, b) => a.cents - b.cents);
    const markRadius = markRadiusFor(sorted.length);

    for (const note of sorted) {
      const [, y] = position(note.cents - rotation, RADIUS);
      top = Math.min(top, y - markRadius);
      bottom = Math.max(bottom, y + markRadius);
    }
    if (nameRows > 0) {
      const nameRadius = RADIUS + markRadius + NAME_OFFSET + NAME_ROW_SPACING * (nameRows - 1);
      top = Math.min(top, CENTER - nameRadius - NAME_HALF_HEIGHT);
      bottom = Math.max(bottom, CENTER + nameRadius + NAME_HALF_HEIGHT);
    }
    for (const gapLabel of showGaps ? gapLabelsFor(sorted, markRadius, rotation) : []) {
      top = Math.min(top, gapLabel.y - GAP_LABEL_HALF_HEIGHT);
      bottom = Math.max(bottom, gapLabel.y + GAP_LABEL_HALF_HEIGHT);
    }
  }

  return [top - MARGIN, bottom + MARGIN];
}
