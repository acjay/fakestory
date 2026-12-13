/**
 * The spelled scale on a treble staff: whole notes in a natural key signature,
 * with a sharp or double sharp written before each note that needs one. It's
 * laid out on the same columns as the names below it (see scaleSpelling.css),
 * so each note sits over its name.
 */

import type { CSSProperties } from 'react';

import type { StaffNote } from './model';
import { DOUBLE_SHARP, SHARP, TREBLE_CLEF, WHOLE_NOTE, type Glyph } from './staffGlyphs';

/** All in staff spaces. The clef's column, then a column per note: these match the names' grid. */
export const CLEF_COLUMN = 4;
export const NOTE_COLUMN = 6;

/** From the top of the drawing to the bottom line, and below it: room for D6 above the staff, with its ledger lines, and the clef's tail below. */
const TOP = 7.5;
const BOTTOM = 1.2;
const BOTTOM_LINE = 0;

/** A step's height: the bottom line (E4) at 0, each step up half a space higher. */
const yOf = (step: number) => BOTTOM_LINE - step / 2;

const LEDGER_OVERHANG = 0.4;
const ACCIDENTAL_GAP = 0.25;

/** About the 8px rounding of the names' cells, in staff spaces at a typical size. */
const PLAYING_ROUNDING = 0.6;

/** The playing note's column, rounded at the top only: its name's cell below rounds the bottom. */
function playingColumn(left: number): string {
  const right = left + NOTE_COLUMN;
  const r = PLAYING_ROUNDING;
  return `M${left} ${BOTTOM}V${-TOP + r}Q${left} ${-TOP} ${left + r} ${-TOP}H${right - r}Q${right} ${-TOP} ${right} ${-TOP + r}V${BOTTOM}Z`;
}

function Use({ glyph, x, y }: { glyph: Glyph; x: number; y: number }) {
  return <path d={glyph.d} transform={`translate(${x} ${y})`} />;
}

/** The ledger lines a note needs, as steps: below the staff (C4 and lower), or above it (A5 and higher). */
function ledgerSteps(step: number): number[] {
  const steps: number[] = [];
  for (let ledger = -2; ledger >= step; ledger -= 2) steps.push(ledger);
  for (let ledger = 10; ledger <= step; ledger += 2) steps.push(ledger);
  return steps;
}

export function TrebleStaff({
  notes,
  colors,
  playing,
  label,
}: {
  notes: StaffNote[];
  /** Each note's color, for lighting it up while it plays. */
  colors: string[];
  /** The index of the note playing, if any. */
  playing?: number;
  label: string;
}) {
  const width = CLEF_COLUMN + notes.length * NOTE_COLUMN;
  const centerOf = (index: number) => CLEF_COLUMN + (index + 0.5) * NOTE_COLUMN;

  return (
    <svg className="treble-staff" viewBox={`0 ${-TOP} ${width} ${TOP + BOTTOM}`} role="img" aria-label={label}>
      {playing !== undefined && (
        <path
          className="treble-staff-playing"
          d={playingColumn(centerOf(playing) - NOTE_COLUMN / 2)}
          style={{ '--note-color': colors[playing] } as CSSProperties}
        />
      )}

      {[0, 2, 4, 6, 8].map((step) => (
        <line key={step} className="treble-staff-line" x1={0.2} x2={width - 0.2} y1={yOf(step)} y2={yOf(step)} />
      ))}

      {/* The clef curls round the G line, two steps up from the bottom. */}
      <Use glyph={TREBLE_CLEF} x={0.6} y={yOf(2)} />

      {notes.map((note, index) => {
        const x = centerOf(index) - WHOLE_NOTE.width / 2;
        const y = yOf(note.step);
        const accidental = note.sharps === 2 ? DOUBLE_SHARP : note.sharps === 1 ? SHARP : undefined;
        return (
          <g key={index} className={index === playing ? 'treble-staff-note is-playing' : 'treble-staff-note'}>
            {ledgerSteps(note.step).map((step) => (
              <line
                key={step}
                className="treble-staff-line"
                x1={x - LEDGER_OVERHANG}
                x2={x + WHOLE_NOTE.width + LEDGER_OVERHANG}
                y1={yOf(step)}
                y2={yOf(step)}
              />
            ))}
            {accidental && <Use glyph={accidental} x={x - ACCIDENTAL_GAP - accidental.width} y={y} />}
            <Use glyph={WHOLE_NOTE} x={x} y={y} />
          </g>
        );
      })}
    </svg>
  );
}
