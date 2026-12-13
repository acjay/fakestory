/**
 * The tables beside the scale generator's circle (see ScaleGeneratorDemo):
 * the diatonic scale picked out, with how far it is from Pythagorean tuning;
 * the scale's notes; or the gaps for every size so far.
 */

import { useEffect, useRef } from 'react';

import { formatDistance, spokenDistance, type PitchUnits } from '../../music/pitchDistances';
import { usePitchUnits } from '../../pitchUnits';
import { MathText } from '../MathText';
import { ScrollBox } from '../ScrollBox';
import type { CircleNote } from '../views/OctaveCircle';
import { noteRows, pythagoreanDiatonicCents, statisticsTable } from './model';

/** Our diatonic scale picked from the chromatic notes, each note's gap from the start and from the one before. */
export function DiatonicScaleTable({ scale }: { scale: { note: CircleNote; cents: number }[] }) {
  const units = usePitchUnits();
  const number = (cents: number) => formatDistance(cents, units, { withUnit: false });
  const spoken = (cents: number) => spokenDistance(formatDistance(Math.abs(cents), units));

  return (
    <div className="scale-generator-statistics is-notes">
      <div className="demo-panel-head demo-rows-head">
        <strong>The scale</strong>
        <span>in {units}</span>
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
            {scale.map(({ note, cents }, index) => {
              const gap = index === 0 ? null : cents - scale[index - 1].cents;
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
                  <td className="scale-gap">{number(cents)}</td>
                  <Offset
                    cents={difference}
                    units={units}
                    title={`The ${ordinal(index + 1)} note is now ${spoken(difference)} ${difference < 0 ? 'lower' : 'higher'} than in Pythagorean tuning`}
                  />
                  <td className="scale-gap">{gap === null ? '–' : number(gap)}</td>
                  <Offset
                    cents={gapDifference}
                    units={units}
                    title={`The gap between the ${ordinal(index)} and ${ordinal(index + 1)} note is now ${spoken(gapDifference)} ${gapDifference < 0 ? 'narrower' : 'wider'} than in Pythagorean tuning`}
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
  );
}

/**
 * The scale's notes and their distance above the first, in order around the octave, the newest
 * highlighted. `slots` is how many rows to keep room for: in a step-through,
 * every note it will reach.
 */
export function NotesTable({ size, slots, newestId }: { size: number; slots: number; newestId: string | null }) {
  const units = usePitchUnits();

  return (
    <div className="scale-generator-statistics is-notes">
      <div className="demo-panel-head demo-rows-head">
        <strong>The notes</strong>
        <span>in {units}</span>
      </div>

      {/* Side by side in two halves past 7 notes, to save height. */}
      <div className="scale-notes-columns">
        {notesColumns(noteRows(size), slots).map((column, index) => (
          <div key={index} className="scale-notes-column">
            <ScrollBox className="scale-generator-table-scroll">
              <table className="scale-generator-table scale-generator-notes">
                <thead>
                  <tr>
                    <th scope="col">Note</th>
                    <th scope="col">{units === 'cents' ? 'Cents' : 'Octaves'}</th>
                  </tr>
                </thead>
                <tbody>
                  {column.rows.map((row) => {
                    const isNewest = row.id === newestId;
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
                        <td>{formatDistance(row.cents, units, { withUnit: false })}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </ScrollBox>

            {/* In a step-through, room below for the notes still to come, so the demo (and
                the page under it) doesn't grow as they're added. Invisible rows the same size. */}
            {column.toCome > 0 && (
              <table className="scale-generator-table scale-generator-notes scale-notes-to-come" aria-hidden="true">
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
  );
}

/** The gaps for every size of scale so far, the current one kept in view. */
export function GapsTable({ size }: { size: number }) {
  const units = usePitchUnits();
  const number = (cents: number) => formatDistance(cents, units, { withUnit: false });

  // Keep the current size's row in view, scrolling only the table's own box.
  const tableScroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = tableScroll.current;
    const row = box?.querySelector<HTMLElement>('tr.is-current');
    if (box && row) {
      box.scrollTop = Math.max(0, row.offsetTop + row.offsetHeight - box.clientHeight);
    }
  }, [size]);

  return (
    <div className="scale-generator-statistics">
      <div className="demo-panel-head demo-rows-head">
        <strong>Gaps by scale size</strong>
        <span>in {units}</span>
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
            {statisticsTable(size).map(({ size: rowSize, statistics }) => (
              <tr
                key={rowSize}
                className={rowSize === size ? 'is-current' : undefined}
                aria-current={rowSize === size || undefined}
              >
                <th scope="row">{rowSize}</th>
                <td>{number(statistics.biggest)}</td>
                <td>{number(statistics.smallest)}</td>
                <td>{statistics.sizes}</td>
                <td>{statistics.sizes > 1 ? number(statistics.standardDeviation) : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollBox>
    </div>
  );
}

/** The usual diatonic scale, in cents above its first note, to compare with. */
export const NORMAL_DIATONIC = pythagoreanDiatonicCents();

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

/**
 * The cell beside a number in the table: how far it is from Pythagorean
 * tuning, e.g. "−23" (or "−0.019" in octaves), or empty if it isn't, in its own column so the
 * differences line up.
 */
function Offset({ cents, units, title }: { cents: number; units: PitchUnits; title: string }) {
  if (cents === 0) {
    return <td className="scale-offset" />;
  }
  return (
    <td className="scale-offset is-off" title={title}>
      {formatDistance(cents, units, { signed: true, withUnit: false })}
    </td>
  );
}

/** 1 → "1st", 2 → "2nd", 3 → "3rd", 4 → "4th": the scale's notes, up to the 8th. */
function ordinal(n: number): string {
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n] ?? 'th'}`;
}
