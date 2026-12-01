import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { CONCERT_PITCH_BASE, formatBase, isConcertPitch } from '../../audio/toneSettings';
import { noteFrequency, parseNote } from '../../music/notes';
import { demoFromUrl } from '../registry';
import { BaseToneDemo } from './BaseToneDemo';

describe('the base tone demo', () => {
  it('is embedded from its URL', () => {
    expect(demoFromUrl('https://fakestory.music/demos/base-tone/')?.slug).toBe('base-tone');
  });

  it('knows concert pitch: the base that puts ε1 at 220 Hz, as every demo plays it', () => {
    expect(CONCERT_PITCH_BASE).toBe(173.83);
    expect(noteFrequency(parseNote('ε1')!, CONCERT_PITCH_BASE)).toBeCloseTo(220, 2);
    expect(isConcertPitch(173.83)).toBe(true);
    expect(isConcertPitch(174.61)).toBe(false);
    expect(formatBase(173.83)).toBe('173.83');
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
