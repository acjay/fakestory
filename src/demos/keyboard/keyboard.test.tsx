import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { demoFromUrl } from '../registry';
import { KeyboardDemo } from './KeyboardDemo';
import { frequencyOf, KEYS, scaleFromParams, SCALES } from './model';

describe('the keyboard demo', () => {
  it('is embedded from its URL, playing the diatonic scale unless told otherwise', () => {
    expect(demoFromUrl('https://fakestory.alanjay1.workers.dev/demos/keyboard/?scale=chromatic')?.slug).toBe(
      'keyboard',
    );
    expect(scaleFromParams(new URLSearchParams(''))).toBe('diatonic');
    expect(scaleFromParams(new URLSearchParams('scale=chromatic'))).toBe('chromatic');
  });

  it('plays the white keys for the diatonic scale, and every key for the chromatic', () => {
    expect(SCALES.diatonic.keys.map((key) => key.name).join(' ')).toBe('C D E F G A B C');
    expect(SCALES.chromatic.keys).toHaveLength(13);
  });

  it('tunes the keys in equal temperament from middle C, an octave up at the top', () => {
    expect(frequencyOf(KEYS[0])).toBeCloseTo(261.63, 2);
    expect(frequencyOf(KEYS[9])).toBeCloseTo(440, 1); // A
    expect(frequencyOf(KEYS[12])).toBeCloseTo(2 * frequencyOf(KEYS[0]), 6);
  });

  it('draws eight white keys and five black ones, each a button', () => {
    const html = renderToStaticMarkup(<KeyboardDemo params={new URLSearchParams()} title="Keyboard" />);

    expect(html.match(/keyboard-key is-white/g)).toHaveLength(8);
    expect(html.match(/keyboard-key is-black/g)).toHaveLength(5);
    expect(html).toContain('C major · white keys');
  });
});
