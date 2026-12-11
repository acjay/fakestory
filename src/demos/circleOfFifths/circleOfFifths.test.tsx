import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { CircleOfFifthsDemo } from './CircleOfFifthsDemo';
import { fifthsNotes, fifthsSteps, sizeFromParams } from './model';

describe('circle of fifths', () => {
  it('has the seven diatonic notes by default, in the order the fifths stack', () => {
    expect(fifthsNotes(sizeFromParams(new URLSearchParams(''))).map((note) => note.label)).toEqual([
      'α',
      'β',
      'γ',
      'δ',
      'ε',
      'ζ',
      'η',
    ]);
    expect(sizeFromParams(new URLSearchParams('size=5'))).toBe(5);
    expect(sizeFromParams(new URLSearchParams('size=99'))).toBe(7);
  });

  it('steps a perfect fifth each time, except back to α', () => {
    expect(fifthsSteps(fifthsNotes(7)).map((step) => Math.round(step.cents))).toEqual([
      702, 702, 702, 702, 702, 702, 588,
    ]);
  });

  it('labels the step that isn’t a fifth, and makes each note playable', () => {
    const html = renderToStaticMarkup(<CircleOfFifthsDemo params={new URLSearchParams('')} title="Circle" />);

    expect(html.match(/class="circle-of-fifths-step is-odd"[^>]*>\+0\.490 oct/g)).toHaveLength(1);
    expect(html.match(/role="button"/g)).toHaveLength(7);
    expect(html).not.toContain('octave-circle-ring');
  });
});
