import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { letterName } from '../sharps/model';
import { spelledScale, startFromParams } from './model';
import { ScaleSpellingDemo } from './ScaleSpellingDemo';

/** A scale as it's shown: each name, with the note played for it where that differs. */
const shown = (start: number) =>
  spelledScale(start).map((note) => (note.standsIn ? `${note.name} (${letterName(note.played.fifths)})` : note.name));

describe('spelling the scale', () => {
  it('uses only natural notes from F, going up', () => {
    expect(shown(0)).toEqual(['F', 'G', 'A', 'B', 'C', 'D', 'E']);
  });

  it('uses each letter once from any of the 12 notes', () => {
    for (let start = 0; start < 12; start++) {
      const letters = spelledScale(start).map((note) => note.name[0]);
      expect(new Set(letters).size).toBe(7);
    }
  });

  it('names notes beyond the 12 for what they stand in for, and plays the chromatic note', () => {
    // From C: the sharps it needs are among the 12.
    expect(shown(1)).toEqual(['C', 'D', 'E', 'F♯', 'G', 'A', 'B']);
    // From C♯: E♯, B♯ and F𝄪 are beyond them, played as F, C and G.
    expect(shown(8)).toEqual(['C♯', 'D♯', 'E♯ (F)', 'F𝄪 (G)', 'G♯', 'A♯', 'B♯ (C)']);
    // From A♯, the last of the 12.
    expect(shown(11)).toEqual(['A♯', 'B♯ (C)', 'C𝄪 (D)', 'D𝄪 (E)', 'E♯ (F)', 'F𝄪 (G)', 'G𝄪 (A)']);
  });

  it('starts where the URL says, or on F', () => {
    expect(letterName(startFromParams(new URLSearchParams('start=C%23')))).toBe('C♯');
    expect(letterName(startFromParams(new URLSearchParams('start=D♯')))).toBe('D♯');
    expect(startFromParams(new URLSearchParams('start=Bb'))).toBe(0);
    expect(startFromParams(new URLSearchParams())).toBe(0);
  });

  it('shows the stepper, the circle and the spelled scale', () => {
    const html = renderToStaticMarkup(
      <ScaleSpellingDemo params={new URLSearchParams('start=C%23')} title="Spelling the scale" />,
    );

    // The stepper, on C♯ between C and D, and the play button saying where it starts.
    expect(html).toContain('Starting note');
    expect(html).toContain('aria-label="Start on C"');
    expect(html).toContain('aria-label="Start on D"');
    expect(html).toMatch(/Play the scale from <span aria-live="polite">C♯<\/span>/);
    expect(html).toContain('the scale from C♯ ringed');
    expect(html).toContain(
      '<span class="scale-spelling-name">E♯</span><span class="scale-spelling-using">(using F)</span>',
    );
  });
});
