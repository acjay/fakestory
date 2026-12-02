import { describe, expect, it } from 'vitest';

import { ALL_NOTES, CHROMATIC_EXTRAS, SCALE, STAGES, stepGaps } from './model';

describe('a change in perspective', () => {
  it('builds the diatonic scale, then the chromatic scale around it', () => {
    expect(STAGES.map((stage) => stage.notes.length)).toEqual([1, 8, 13, 13]);
    expect(CHROMATIC_EXTRAS.map((note) => note.name)).toEqual(['θ1', 'κ1', 'μ1', 'ι1', 'λ1'].sort(byCents));
  });

  it('puts one chromatic note inside each whole step, and none inside a half step', () => {
    const steps = stepGaps();

    SCALE.slice(1).forEach((note, index) => {
      const below = SCALE[index];
      const inside = ALL_NOTES.filter((each) => each.cents > below.cents && each.cents < note.cents);
      expect(inside).toHaveLength(steps[index].startsWith('Whole') ? 1 : 0);
    });
  });
});

/** Orders names the way the model does: by pitch. */
function byCents(a: string, b: string): number {
  const cents = (name: string) => ALL_NOTES.find((note) => note.name === name)!.cents;
  return cents(a) - cents(b);
}
