/**
 * Note buttons: one or more buttons, each playing a note or a few notes
 * together, in the reader's tone. Rebuilt from four CodePen demos (the base
 * tone, an octave up and down, and two-note harmonies), which are now URL
 * configurations of this one (see `model.ts`).
 *
 * With `grid`, it's instead a table of every pair of notes: first notes down
 * the side, second notes across the top, each cell a button playing the pair
 * and showing the interval between them in cents and as a ratio.
 */

import { useState } from 'react';

import { colorForCents } from '../../music/colors';
import { formatDistance, spokenDistance } from '../../music/pitchDistances';
import { usePitchUnits } from '../../pitchUnits';
import { noteFrequency, noteLabel, type Note } from '../../music/notes';
import { DemoError } from '../DemoError';
import { ScrollBox } from '../ScrollBox';
import { DemoHeader } from '../DemoHeader';
import { MathText } from '../MathText';
import { useNotePlayer } from '../useNotePlayer';
import {
  buttonsFromParams,
  centsSpan,
  frequenciesOf,
  gridCell,
  gridCellsFromParams,
  gridFromParams,
  gridHasOctaves,
  hertzLabel,
  isOddSpan,
  labelKindFromParams,
  type NoteButton,
} from './model';

import '../demo.css';
import './noteButtons.css';

export function NoteButtonsDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [buttons] = useState(() => buttonsFromParams(params));
  const [grid] = useState(() => gridFromParams(params));
  const units = usePitchUnits();
  const [gridAsGiven] = useState(() => gridHasOctaves(params));
  const [gridCells] = useState(() => gridCellsFromParams(params));
  const [labelKind] = useState(() => labelKindFromParams(params));
  const { tone, playing, error, play } = useNotePlayer();

  function playButton(button: NoteButton) {
    const hertz = hertzLabel(button, tone.baseFrequency);
    void play(frequenciesOf(button, tone.baseFrequency), {
      id: button.label,
      text: `Playing ${button.label} (${hertz})`,
    });
  }

  return (
    <div className="demo note-buttons-demo">
      <DemoHeader title={title} />

      {grid && (
        <ScrollBox className="interval-grid-scroll">
          <table className="interval-grid">
            <thead>
              <tr>
                {/* Which note is which, unless they play where they are, where the order doesn't matter. */}
                <th scope="col" className="interval-grid-corner">
                  {!gridAsGiven && (
                    <>
                      <span className="interval-grid-axis-across">2nd note →</span>
                      <span className="interval-grid-axis-down">1st note ↓</span>
                    </>
                  )}
                </th>
                {grid.map((second) => (
                  <th key={gridKey(second)} scope="col">
                    <GridHeading note={second} asGiven={gridAsGiven} baseFrequency={tone.baseFrequency} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grid.map((first) => (
                <tr key={gridKey(first)}>
                  <th scope="row">
                    <GridHeading note={first} asGiven={gridAsGiven} baseFrequency={tone.baseFrequency} />
                  </th>
                  {grid.map((second) => {
                    const cell = gridCell(first, second, { asGiven: gridAsGiven });
                    const names = cell.button.notes.map((n) => n.name);
                    const isSounding = playing?.id === cell.button.label;

                    // Just a play button: the headings say what's in it. A note with itself plays alone.
                    const spoken =
                      gridCells === 'play'
                        ? names.length === 1
                          ? `Play ${names[0]}, ${hertzLabel(cell.button, tone.baseFrequency).replace('Hz', 'hertz')}`
                          : `Play ${names.join(' and ')} together, ${hertzLabel(cell.button, tone.baseFrequency).replace(' + ', ' and ').replace('Hz', 'hertz')}`
                        : `Play ${names.join(' and ')} together: ${spokenDistance(formatDistance(cell.cents, units))}, ${cell.ratio}`;

                    return (
                      <td key={gridKey(second)}>
                        <button
                          type="button"
                          className={`note-button interval-grid-button${gridCells === 'play' ? ' is-play-only' : ''}${isSounding ? ' is-sounding' : ''}`}
                          aria-label={spoken}
                          aria-pressed={isSounding}
                          onClick={() => playButton(cell.button)}
                        >
                          {gridCells === 'play' ? (
                            <span aria-hidden="true">▶</span>
                          ) : (
                            <>
                              <span className="interval-grid-ratio">{cell.ratio}</span>
                              <span className="note-button-hertz">{formatDistance(cell.cents, units)}</span>
                            </>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollBox>
      )}

      {!grid && (
        <div className="note-buttons">
          {buttons.map((button) => {
            const hertz = hertzLabel(button, tone.baseFrequency);
            const names = button.notes.map((n) => n.name);

            // Under the notes: their hertz, or with `label=cents`, how far apart they are.
            const showsCents = labelKind === 'cents' && button.notes.length > 1;
            const span = formatDistance(centsSpan(button), units);
            const spoken =
              names.length === 1
                ? `Play ${names[0]}, ${hertz.replace('Hz', 'hertz')}`
                : showsCents
                  ? `Play ${names.join(' and ')} together, ${spokenDistance(span)} apart`
                  : `Play ${names.join(' and ')} together, ${hertz.replace(' + ', ' and ').replace('Hz', 'hertz')}`;

            return (
              <button
                key={button.label}
                type="button"
                className={`note-button${playing?.id === button.label ? ' is-sounding' : ''}`}
                aria-label={spoken}
                aria-pressed={playing?.id === button.label}
                onClick={() => playButton(button)}
              >
                <span className="note-button-names">
                  {button.notes.map((n, i) => (
                    <span key={n.name} className="note-button-note">
                      {i > 0 && <span className="note-button-and"> & </span>}
                      <span
                        className="note-button-swatch"
                        style={{ background: n.color.css, color: n.color.text }}
                        aria-hidden="true"
                      >
                        <MathText text={n.name} />
                      </span>
                    </span>
                  ))}
                </span>
                {showsCents ? (
                  <span className={`note-button-hertz${isOddSpan(button, buttons) ? ' is-odd' : ''}`}>{span}</span>
                ) : (
                  <span className="note-button-hertz">{hertz}</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <DemoError error={error} />
    </div>
  );
}

/** A grid note's key: its name, with its octave. */
function gridKey(note: Note): string {
  return noteLabel(note);
}

/**
 * A row's or column's note: its name in its pitch color, or, with the notes
 * where they are (`grid=α0,β0,…`), its name with its octave and its hertz.
 */
function GridHeading({ note, asGiven, baseFrequency }: { note: Note; asGiven: boolean; baseFrequency: number }) {
  if (!asGiven) {
    return <NoteSwatch name={note.pitchClass.name} cents={note.pitchClass.cents} />;
  }
  const hertz = Math.round(noteFrequency(note, baseFrequency) * 10) / 10;
  return (
    <span className="interval-grid-heading">
      <NoteSwatch name={noteLabel(note)} cents={note.pitchClass.cents} />
      <span className="note-button-hertz">{Number.isInteger(hertz) ? hertz : hertz.toFixed(1)} Hz</span>
    </span>
  );
}

/** A note's name in its pitch color, as on the note buttons. */
function NoteSwatch({ name, cents }: { name: string; cents: number }) {
  const color = colorForCents(cents);
  return (
    <span className="note-button-swatch" style={{ background: color.css, color: color.text }}>
      <MathText text={name} />
    </span>
  );
}
