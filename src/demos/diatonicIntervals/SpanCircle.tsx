/**
 * The octave circle for the interval-names demos (diatonic, and in the
 * chromatic scale): the notes, both chosen notes ringed, an arc outside the
 * ring bracketing the letters the interval spans, and hops inside it
 * counting its chromatic steps. It moves with useSpanMotion.
 *
 * By default it shows the seven natural notes, with the five sharps between
 * them as small pale marks. With `allNotes`, all twelve are full notes, each
 * named; a name wider than a letter (e.g. "F♯/G♭") follows the circle's
 * curve, rather than sticking out sideways.
 */

import { useId, type KeyboardEvent } from 'react';

import { NoteLabel, NoteLetterTitle } from '../views/NoteLabel';
import { type FifthsNote } from '../sharps/model';
import { CHROMATIC, CHROMATIC_BY_PITCH, centsAtStep, isNatural } from './model';
import { type SpanPlace } from './useSpanMotion';

// The circle's geometry, matching the shared octave circle's.
const CENTER = 200;
const RADIUS = 140;
const NOTE_RADIUS = 20;
const SHARP_RADIUS = 7;
/** Names sit clear of the wider (dashed) ring around the top note. */
const NAME_RADIUS = RADIUS + 50;

/** The diatonic arc: outside the names, from just before the first note to just past the second. */
const SPAN_RADIUS = NAME_RADIUS + 30;
const SPAN_LABEL_RADIUS = SPAN_RADIUS + 20;
const SPAN_PAD_CENTS = 40;

/** The chromatic hops: inside the ring, each dipping toward the middle. */
const HOP_RADIUS = RADIUS - NOTE_RADIUS - 6;
const HOP_DIP_RADIUS = HOP_RADIUS - 18;
const HOP_LABEL_RADIUS = HOP_DIP_RADIUS - 14;

const VIEW = { left: -60, top: -60, size: 520 };

/** Cents of a name's curve either side of its note: room for the widest. */
const NAME_CURVE_CENTS = 150;

/** A place on the circle, by cents above α (at the top, going clockwise), at a radius. */
function at(cents: number, radius: number): [number, number] {
  const angle = (cents / 1200) * 2 * Math.PI;
  return [CENTER + radius * Math.sin(angle), CENTER - radius * Math.cos(angle)];
}

export function SpanCircle({
  place,
  colors,
  nameOf,
  allNotes = false,
  letterCount,
  topIsLower = false,
  playingIds,
  onActivate,
  label,
}: {
  /** Where the interval is drawn: it moves when the notes change. */
  place: SpanPlace;
  /** The bottom and top notes' colors, for their rings. */
  colors: [string, string];
  /** Each note's name, outside the ring. */
  nameOf: (note: FifthsNote) => string;
  /** All twelve notes, in full and named, rather than the naturals with the sharps as marks. */
  allNotes?: boolean;
  /** The count over the arc: by default, the natural notes inside it. */
  letterCount?: number;
  /** The top note sounds lower than the bottom one (e.g. C♯ up to C): the span is drawn down from it. */
  topIsLower?: boolean;
  playingIds: string[];
  onActivate: (note: FifthsNote) => void;
  label: string;
}) {
  const { low, high, reach } = place;
  const start = centsAtStep(low);
  const end = centsAtStep(high);

  // The natural notes inside the interval as it's drawn: its bracket's count, as it grows or shrinks.
  const EPSILON = 0.001;
  const firstWhole = Math.ceil(low - EPSILON);
  const diatonicCount = Array.from({ length: Math.max(0, Math.floor(high + EPSILON) - firstWhole + 1) }, (_, k) =>
    isNatural(CHROMATIC_BY_PITCH[(((firstWhole + k) % 12) + 12) % 12]),
  ).filter(Boolean).length;

  // Each chromatic step the interval covers, even partly: drawn as far as it reaches.
  const hops = Array.from({ length: Math.max(0, Math.ceil(high - EPSILON) - Math.floor(low + EPSILON)) }, (_, k) => {
    const step = Math.floor(low + EPSILON) + k;
    return { step, from: Math.max(0, low - step), to: Math.min(1, high - step) };
  }).filter((hop) => hop.to - hop.from > EPSILON);

  const shown = CHROMATIC.filter((note) => allNotes || isNatural(note));
  // Curved names' paths need ids unique to this circle.
  const idPrefix = `span-circle-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  const onKey = (note: FifthsNote) => (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onActivate(note);
    }
  };

  return (
    <svg
      className="octave-circle diatonic-intervals-svg"
      viewBox={`${VIEW.left} ${VIEW.top} ${VIEW.size} ${VIEW.size}`}
      role="group"
      aria-label={label}
    >
      <circle className="octave-circle-ring" cx={CENTER} cy={CENTER} r={RADIUS} />

      <g aria-hidden="true">
        <SpanArc from={start - SPAN_PAD_CENTS} to={end + reach * SPAN_PAD_CENTS} />
        {/* The count shows once the bracket is open, not while it's folded to a tick. */}
        <text
          className="diatonic-intervals-span-label"
          {...xy(at((start + end) / 2, SPAN_LABEL_RADIUS))}
          opacity={Math.max(0, reach)}
        >
          {letterCount ?? diatonicCount}
        </text>

        {hops.map((hop) => (
          <Hop
            key={hop.step}
            from={centsAtStep(hop.step)}
            to={centsAtStep(hop.step + 1)}
            drawn={[hop.from, hop.to]}
            count={hop.from < EPSILON && hop.to > 1 - EPSILON ? hop.step - firstWhole + 1 : undefined}
          />
        ))}
      </g>

      {CHROMATIC.filter((note) => !allNotes && !isNatural(note)).map((note) => (
        <circle
          key={note.id}
          className="diatonic-intervals-sharp"
          {...cxy(at(note.cents, RADIUS))}
          r={SHARP_RADIUS}
          aria-hidden="true"
        />
      ))}

      {shown.map((note) =>
        nameOf(note).length > 1 && allNotes ? (
          <CurvedName key={`name-${note.id}`} id={`${idPrefix}-${note.id}`} cents={note.cents} text={nameOf(note)} />
        ) : (
          <text
            key={`name-${note.id}`}
            className="octave-circle-name"
            {...xy(at(note.cents, NAME_RADIUS))}
            aria-hidden="true"
          >
            {nameOf(note)}
          </text>
        ),
      )}

      {(topIsLower ? [end, start] : [start, end]).map((cents, index) => (
        <circle
          key={index}
          className={`octave-circle-ring-sounding${index === 1 ? ' is-dashed' : ''}`}
          {...cxy(at(cents, RADIUS))}
          r={NOTE_RADIUS + 7 + (index === 1 ? 5 : 0)}
          stroke={colors[index]}
          aria-hidden="true"
        />
      ))}

      {shown.map((note) => {
        const [x, y] = at(note.cents, RADIUS);
        const isPlaying = playingIds.includes(note.id);
        return (
          <g
            key={note.id}
            className={`octave-circle-note${isPlaying ? ' octave-circle-note-playing' : ''}`}
            role="button"
            tabIndex={0}
            aria-label={`Play ${nameOf(note).replace('/', ' or ')}`}
            onClick={() => onActivate(note)}
            onKeyDown={onKey(note)}
          >
            <NoteLetterTitle name={note.label} />
            <circle className="octave-circle-focus" cx={x} cy={y} r={NOTE_RADIUS + 4} />
            <circle cx={x} cy={y} r={NOTE_RADIUS} fill={note.color.css} />
            <NoteLabel
              name={note.label}
              x={x}
              y={y}
              fill={note.color.text}
              fontSize={16}
              className="octave-circle-label"
            />
          </g>
        );
      })}
    </svg>
  );
}

/** The bracket outside the ring: an arc over the spanned notes, with short ticks in at each end. */
function SpanArc({ from, to }: { from: number; to: number }) {
  const [x1, y1] = at(from, SPAN_RADIUS);
  const [x2, y2] = at(to, SPAN_RADIUS);
  const [tx1, ty1] = at(from, SPAN_RADIUS - 10);
  const [tx2, ty2] = at(to, SPAN_RADIUS - 10);
  const largeArc = to - from > 600 ? 1 : 0;
  return (
    <path
      className="diatonic-intervals-span"
      d={`M ${tx1} ${ty1} L ${x1} ${y1} A ${SPAN_RADIUS} ${SPAN_RADIUS} 0 ${largeArc} 1 ${x2} ${y2} L ${tx2} ${ty2}`}
    />
  );
}

/**
 * One chromatic step, inside the ring: a hop from one note to the next, dipping toward the middle.
 * `drawn` is the part of it to draw, from 0 to 1 along it, while the interval grows or shrinks
 * over it; it's numbered once it's whole.
 */
function Hop({
  from,
  to,
  drawn: [drawnFrom, drawnTo],
  count,
}: {
  from: number;
  to: number;
  drawn: [number, number];
  count?: number;
}) {
  const [x1, y1] = at(from, HOP_RADIUS);
  const [x2, y2] = at(to, HOP_RADIUS);
  const [cx, cy] = at((from + to) / 2, HOP_DIP_RADIUS * 2 - HOP_RADIUS);
  return (
    <>
      <path
        className="diatonic-intervals-hop"
        d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
        pathLength={1}
        strokeDasharray={drawnFrom > 0 || drawnTo < 1 ? `${drawnTo - drawnFrom} 2` : undefined}
        strokeDashoffset={drawnFrom > 0 ? -drawnFrom : undefined}
      />
      {count !== undefined && (
        <text className="diatonic-intervals-hop-label" {...xy(at((from + to) / 2, HOP_LABEL_RADIUS))}>
          {count}
        </text>
      )}
    </>
  );
}

/**
 * A name along the circle's curve, centered over its note: clockwise on the
 * top half, counterclockwise on the bottom half, so it reads upright.
 */
function CurvedName({ id, cents, text }: { id: string; cents: number; text: string }) {
  const isBottom = cents > 300 && cents < 900;
  const [from, to] = isBottom
    ? [cents + NAME_CURVE_CENTS, cents - NAME_CURVE_CENTS]
    : [cents - NAME_CURVE_CENTS, cents + NAME_CURVE_CENTS];
  const [x1, y1] = at(from, NAME_RADIUS);
  const [x2, y2] = at(to, NAME_RADIUS);
  return (
    <g aria-hidden="true">
      <path
        id={id}
        d={`M ${x1} ${y1} A ${NAME_RADIUS} ${NAME_RADIUS} 0 0 ${isBottom ? 0 : 1} ${x2} ${y2}`}
        fill="none"
      />
      <text className="octave-circle-name span-circle-curved-name">
        <textPath href={`#${id}`} startOffset="50%">
          {text}
        </textPath>
      </text>
    </g>
  );
}

const xy = ([x, y]: [number, number]) => ({ x, y });
const cxy = ([cx, cy]: [number, number]) => ({ cx, cy });
