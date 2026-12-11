import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { demoFromUrl } from '../registry';
import { PitchUnitsDemo } from './PitchUnitsDemo';

describe('the pitch distance demo', () => {
  it('is embedded from its URL', () => {
    expect(demoFromUrl('https://fakestory.music/demos/pitch-units/')?.slug).toBe('pitch-units');
  });

  it('offers octaves, chosen by default, and cents, each with the happy interval as it reads', () => {
    const html = renderToStaticMarkup(<PitchUnitsDemo params={new URLSearchParams()} title="Pitch distance" />);

    expect(html.match(/type="radio"/g)).toHaveLength(2);
    expect(html).toMatch(/pitch-units-option is-chosen"><input type="radio"[^>]*checked=""/);
    expect(html).toContain('aria-label="β1 is 0.585 octaves above α1"');
    expect(html).toContain('aria-label="β1 is 702 cents above α1"');
  });
});
