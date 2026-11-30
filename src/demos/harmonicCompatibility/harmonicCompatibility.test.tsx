import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { demoFromUrl } from '../registry';
import { HarmonicCompatibilityDemo } from './HarmonicCompatibilityDemo';

describe('the harmonic compatibility demo', () => {
  it('is embedded from its URL', () => {
    expect(demoFromUrl('https://fakestory.alanjay1.workers.dev/demos/harmonic-compatibility/')?.slug).toBe(
      'harmonic-compatibility',
    );
  });

  it('shows both notes’ harmonics, and how many frequencies they share', () => {
    const html = renderToStaticMarkup(
      <HarmonicCompatibilityDemo params={new URLSearchParams('ratio=2:1')} title="Harmonic compatibility" />,
    );

    expect(html).toContain('8 shared frequencies');
    expect(html).toContain('2nd note · 200 Hz');
    expect(html.match(/class="compatibility-harmonic"/g)).toHaveLength(32);
    expect(html).toContain('aria-pressed="true">2:1</button>');
  });
});
