import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { IntervalNamesDemo, NamingIntervalsDemo } from './IntervalNamesDemo';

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

  it('dials the letter, wrapping from G round to A', () => {
    const html = render('notes=G,C');
    expect(html).toContain('aria-label="Bottom note letter"');
    expect(html).toContain('aria-label="Make it F"');
    expect(html).toContain('aria-label="Make it A"');
    // No row of letter buttons any more.
    expect(html).not.toContain('demo-segmented');
  });

  it('dials sharps and flats from the current state: one step either side', () => {
    const html = render('notes=F%23,B%F0%9D%84%AA');
    // F♯: the flat side takes the sharp away (♮), the sharp side adds one (2×♯).
    expect(html).toContain('aria-label="Make it natural"');
    expect(html).toContain('aria-label="Make it double sharp"');
    const sign = (count: string, symbol: string) =>
      `<span class="accidental-sign">${count && `<span class="accidental-sign-count">${count}</span>`}<span class="accidental-sign-symbol">${symbol}</span></span>`;
    expect(html).toContain(`aria-label="sharp">${sign('', '♯')}`);
    // B𝄪 reads 2×♯, not 𝄪, with ♯ and 3×♯ either side.
    expect(html).toContain(`aria-label="double sharp">${sign('2×', '♯')}`);
    expect(html).toContain(sign('3×', '♯'));
  });

  it('says when the top note comes out lower', () => {
    expect(render('notes=C,Cb')).toContain('−114¢, so the top note is a little lower');
  });
});

describe('the naming intervals demo', () => {
  const renderNaming = (query = '') =>
    renderToStaticMarkup(<NamingIntervalsDemo params={new URLSearchParams(query)} title="Test" />);

  it('offers flat, natural or sharp for each note, and no dial for more', () => {
    const html = renderNaming('notes=C,Eb');
    expect(html.match(/class="demo-segmented demo-segmented-compact accidental-choice"/g)).toHaveLength(2);
    expect(html).not.toContain('sharps and flats');
    expect(html).toContain('<button type="button" aria-pressed="true" aria-label="flat">');
    expect(html).toContain('<strong>minor third</strong> (m3)');
  });

  it('counts more than one sharp or flat in the address as one', () => {
    expect(renderNaming('notes=Fbb,Bx')).toContain('<strong>triply augmented fourth</strong>');
  });
});
