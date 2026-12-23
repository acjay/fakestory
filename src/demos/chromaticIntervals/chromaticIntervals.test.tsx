import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { ChromaticIntervalsDemo } from './ChromaticIntervalsDemo';

const render = (query = '') =>
  renderToStaticMarkup(<ChromaticIntervalsDemo params={new URLSearchParams(query)} title="Test" />);

describe('the interval names in the chromatic scale demo', () => {
  it('starts with C up to E, and counts it both ways', () => {
    const html = render();
    expect(html).toContain('<strong>major third</strong> (M3)');
    expect(html).toContain('<th scope="row">Diatonic notes spanned</th><td>3</td>');
    expect(html).toContain('<th scope="row">Chromatic steps taken</th><td>4</td>');
  });

  it('shows all twelve notes, each sharp named with its flat too', () => {
    const html = render();
    expect(html.match(/class="octave-circle-note"/g)).toHaveLength(12);
    expect(html).not.toContain('diatonic-intervals-sharp');
    expect(html).toContain('F♯/G♭</textPath>');
  });

  it('offers flat, natural or sharp for each note, and no dial for more', () => {
    const html = render('notes=C,Eb');
    expect(html.match(/class="demo-segmented demo-segmented-compact accidental-choice"/g)).toHaveLength(2);
    expect(html).not.toContain('sharps and flats');
    expect(html).toContain('<button type="button" aria-pressed="true" aria-label="flat">');
    expect(html).toContain('<strong>minor third</strong> (m3)');
  });

  it('counts the letters, not the pitches, for the interval’s number', () => {
    const html = render('notes=F%23,Bb');
    expect(html).toContain('<strong>diminished fourth</strong> (d4)');
    expect(html).toContain('<th scope="row">Diatonic notes spanned</th><td>4</td>');
    expect(html).toContain('<th scope="row">Chromatic steps taken</th><td>4</td>');
  });

  it('says when the top note sounds lower', () => {
    const html = render('notes=C%23,C');
    expect(html).toContain('<strong>diminished unison</strong>');
    expect(html).toContain('The top note sounds lower.');
    expect(html).toContain('<th scope="row">Chromatic steps taken</th><td>−1</td>');
  });
});
