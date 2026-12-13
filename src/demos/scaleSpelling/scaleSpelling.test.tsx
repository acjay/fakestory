import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { letterName } from '../sharps/model';
import { spelledScale, staffNotes, startFromParams } from './model';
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

  it('writes the scale on a treble staff, starting between F4 and E5, with sharps on the notes', () => {
    const written = (start: number) =>
      staffNotes(spelledScale(start)).map((note) => `${note.letter}${'♯'.repeat(note.sharps)}@${note.step}`);

    // From F: F4 (the first space) up to E5, all natural.
    expect(written(0)).toEqual(['F@1', 'G@2', 'A@3', 'B@4', 'C@5', 'D@6', 'E@7']);
    // From C♯: C5 in the third space, up to B5; F𝄪 is F with two sharps.
    expect(written(8)).toEqual(['C♯@5', 'D♯@6', 'E♯@7', 'F♯♯@8', 'G♯@9', 'A♯@10', 'B♯@11']);
    // From E, the highest start: E5 up to D6, above the staff.
    expect(written(5).at(-1)).toBe('D♯@13');
  });

  it('draws the staff over the names, with a sharp or double sharp before each note that needs one', () => {
    const html = renderToStaticMarkup(
      <ScaleSpellingDemo params={new URLSearchParams('start=C%23')} title="Spelling the scale" />,
    );
    expect(html).toContain(
      'aria-label="The scale from C♯ on a treble staff, with no key signature: C♯, D♯, E♯, F𝄪, G♯, A♯, B♯."',
    );
    // A clef, seven noteheads, six sharps and a double sharp.
    const staff = html.slice(html.indexOf('<svg class="treble-staff"'));
    expect(staff.slice(0, staff.indexOf('</svg>')).match(/<path /g)).toHaveLength(1 + 7 + 7); // nothing is playing, so no highlight
  });
});
