import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { CONCERT_PITCH_BASE, formatBase, isConcertPitch } from '../../audio/toneSettings';
import { demoFromUrl } from '../registry';
import { BaseToneDemo } from './BaseToneDemo';

describe('the base tone demo', () => {
  it('is embedded from its URL', () => {
    expect(demoFromUrl('https://fakestory.music/demos/base-tone/')?.slug).toBe('base-tone');
  });

  it('knows concert pitch: the base that puts ε1, 400 cents up, at 220 Hz', () => {
    expect(CONCERT_PITCH_BASE).toBe(174.61);
    expect(CONCERT_PITCH_BASE * 2 ** (400 / 1200)).toBeCloseTo(220, 1);
    expect(isConcertPitch(174.61)).toBe(true);
    expect(isConcertPitch(175)).toBe(false);
    expect(formatBase(174.61)).toBe('174.61');
    expect(formatBase(200)).toBe('200');
  });

  it('offers the reader’s own base tone, chosen by default, and concert pitch', () => {
    const html = renderToStaticMarkup(<BaseToneDemo params={new URLSearchParams()} title="Base tone" />);

    expect(html.match(/type="radio"/g)).toHaveLength(2);
    expect(html).toMatch(/base-tone-option is-chosen.*My own base tone/);
    expect(html).toContain('A440 concert pitch: set A3 = ');
    expect(html).toContain('= 220 Hz');
  });
});
