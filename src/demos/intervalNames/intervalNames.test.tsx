import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { IntervalNamesDemo } from './IntervalNamesDemo';

const render = (query = '') =>
  renderToStaticMarkup(<IntervalNamesDemo params={new URLSearchParams(query)} title="Test" />);

describe('the interval names demo', () => {
  it('starts with C and E, a major third', () => {
    const html = render();
    expect(html).toContain('<strong>major third</strong> (M3)');
    expect(html).toContain('+408¢');
    expect(html.match(/class="octave-circle-note"/g)).toHaveLength(7);
  });

  it('adds notes off the naturals to the circle, ringed', () => {
    const html = render('notes=F%23,Bb');
    expect(html).toContain('<strong>diminished fourth</strong> (d4)');
    expect(html.match(/class="octave-circle-note"/g)).toHaveLength(9);
    expect(html.match(/octave-circle-ring-sounding/g)).toHaveLength(2);
  });

  it('dials sharps and flats from the current state: one step either side', () => {
    const html = render('notes=F%23,B%F0%9D%84%AA');
    // F♯: the flat side takes the sharp away (♮), the sharp side adds one (2×♯).
    expect(html).toContain('aria-label="Make it natural"');
    expect(html).toContain('aria-label="Make it double sharp"');
    expect(html).toMatch(/aria-label="sharp"[^>]*>♯</);
    // B𝄪 reads 2×♯, not 𝄪, with ♯ and 3×♯ either side.
    expect(html).toMatch(/aria-label="double sharp"[^>]*>2×♯</);
    expect(html).toContain('>3×♯<');
  });

  it('says when the second note comes out lower', () => {
    expect(render('notes=C,Cb')).toContain('−114¢, so the second note is a little lower');
  });
});
