import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { partialsOf } from '../../audio/voices';
import { demoFromUrl } from '../registry';
import { ClangDemo } from './ClangDemo';
import { CLANG, clangValue, LOWEST, PARTIAL_FREQUENCIES } from './model';

describe('the clang demo', () => {
  it('is embedded from its URL', () => {
    expect(demoFromUrl('https://fakestory.alanjay1.workers.dev/demos/clang/')?.slug).toBe('clang');
  });

  it('plays its four partials, at frequencies that aren’t whole multiples', () => {
    const frequencies = partialsOf(CLANG, LOWEST).map((partial) => Math.round(partial.frequency));

    expect(frequencies).toEqual(PARTIAL_FREQUENCIES);
    expect(frequencies.slice(1).some((frequency) => frequency % LOWEST === 0)).toBe(false);
  });

  it('starts silent, strikes, then dies away', () => {
    expect(clangValue(0)).toBe(0);
    const peak = (from: number) =>
      Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(clangValue(from + i / 20000))));
    expect(peak(0.9)).toBeLessThan(peak(0.01) / 4);
  });

  it('lists its partials and draws its waveform', () => {
    const html = renderToStaticMarkup(<ClangDemo params={new URLSearchParams()} title="Clang" />);

    expect(html).toContain('4 inharmonic partials');
    expect(html).toContain('<span>637 Hz</span>');
    expect(html).toContain('class="waveform-line"');
    expect(html).toContain('▶ Play clang');
  });
});
