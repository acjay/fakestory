import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { extensionFromParams, TwoChromaticScalesDemo } from './TwoChromaticScalesDemo';

const render = (query = '') =>
  renderToStaticMarkup(<TwoChromaticScalesDemo params={new URLSearchParams(query)} title="Test" />);

describe('two chromatic scales', () => {
  it('starts with the seven diatonic notes, Diatonic chosen', () => {
    const html = render();
    expect(html.match(/class="octave-circle-note"/g)).toHaveLength(7);
    expect(html).toMatch(/aria-pressed="true"[^>]*>Diatonic</);
  });

  it('fills out to 12 with the sharps or the flats, named in order of pitch from F', () => {
    expect(render('show=sharps')).toContain(
      'Octave circle with 12 notes: α is F, θ is F♯, γ is G, κ is G♯, ε is A, μ is A♯, η is B, β is C, ι is C♯, δ is D, λ is D♯, ζ is E.',
    );
    expect(render('show=flats')).toContain(
      'Octave circle with 12 notes: α is F, ζ⁻ is G♭, γ is G, δ⁻ is A♭, ε is A, β⁻ is B♭, η is B, β is C, ε⁻ is D♭, δ is D, γ⁻ is E♭, ζ is E.',
    );
  });

  it('reads which to show from the URL, defaulting to the diatonic notes', () => {
    expect(extensionFromParams(new URLSearchParams('show=flats'))).toBe('flats');
    expect(extensionFromParams(new URLSearchParams('show=nonsense'))).toBe('diatonic');
  });
});
