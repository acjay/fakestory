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
  gridFromParams,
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
                <th scope="col" className="interval-grid-corner">
                  <span className="interval-grid-axis-across">2nd note →</span>
                  <span className="interval-grid-axis-down">1st note ↓</span>
                </th>
                {grid.map((second) => (
                  <th key={second.pitchClass.name} scope="col">
                    <NoteSwatch name={second.pitchClass.name} cents={second.pitchClass.cents} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grid.map((first) => (
                <tr key={first.pitchClass.name}>
                  <th scope="row">
                    <NoteSwatch name={first.pitchClass.name} cents={first.pitchClass.cents} />
                  </th>
                  {grid.map((second) => {
                    const cell = gridCell(first, second);
                    const [lower, upper] = cell.button.notes.map((n) => n.name);
                    const isSounding = playing?.id === cell.button.label;

                    return (
                      <td key={second.pitchClass.name}>
                        <button
                          type="button"
                          className={`note-button interval-grid-button${isSounding ? ' is-sounding' : ''}`}
                          aria-label={`Play ${lower} and ${upper} together: ${spokenDistance(formatDistance(cell.cents, units))}, ${cell.ratio}`}
                          aria-pressed={isSounding}
                          onClick={() => playButton(cell.button)}
                        >
                          <span className="interval-grid-ratio">{cell.ratio}</span>
                          <span className="note-button-hertz">{formatDistance(cell.cents, units)}</span>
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

/** A note's name in its pitch color, as on the note buttons. */
function NoteSwatch({ name, cents }: { name: string; cents: number }) {
  const color = colorForCents(cents);
  return (
    <span className="note-button-swatch" style={{ background: color.css, color: color.text }}>
      <MathText text={name} />
    </span>
  );
}
