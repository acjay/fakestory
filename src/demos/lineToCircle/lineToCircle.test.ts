import { describe, expect, it } from 'vitest';

import { captionsFromParams, circleTurn, morphNotes, place, shapeAt } from './model';

const notes = morphNotes(200);
const byLabel = (label: string) => notes.find((each) => each.label === label)!;

describe('the notes from the number line to the octave circle', () => {
  it('are α, β and γ over three octaves, from α0 to α3, in order of pitch', () => {
    expect(notes.map((each) => each.label)).toEqual(['α0', 'γ0', 'β0', 'α1', 'γ1', 'β1', 'α2', 'γ2', 'β2', 'α3']);
    expect(byLabel('α1').hertz).toBeCloseTo(200);
    expect(byLabel('α0').hertz).toBeCloseTo(100);
  });

  it('take captions from the URL, keeping the defaults for any left out', () => {
    const captions = captionsFromParams(new URLSearchParams('captions=First||Third'));
    expect(captions[0]).toBe('First');
    expect(captions[1]).toContain('helix');
    expect(captions[2]).toBe('Third');
  });
});

describe('the curve’s shape', () => {
  it('goes from the line (lifting, then winding) to the helix, then flattens into the circle', () => {
    expect(shapeAt(0)).toEqual({ lift: 0, wind: 0, flatten: 0 });
    expect(shapeAt(0.5)).toEqual({ lift: 1, wind: 0, flatten: 0 });
    expect(shapeAt(1)).toEqual({ lift: 1, wind: 1, flatten: 0 });
    expect(shapeAt(2)).toEqual({ lift: 1, wind: 1, flatten: 1 });
  });

  it('is a level number line at first, lowest on the left', () => {
    const placed = notes.map((each) => place(each.cents, 0, shapeAt(0)));
    expect(placed.every((each) => Math.abs(each.y) < 1e-9)).toBe(true);
    expect(placed.every((each, i) => i === 0 || each.x > placed[i - 1].x)).toBe(true);
  });

  it('as a helix, lines up each note with its octaves, one above another', () => {
    const helix = shapeAt(1);
    const [lower, middle, upper] = ['γ0', 'γ1', 'γ2'].map((label) => place(byLabel(label).cents, 300, helix));
    expect(middle.y).toBeLessThan(lower.y);
    const cross = (middle.x - lower.x) * (upper.y - lower.y) - (middle.y - lower.y) * (upper.x - lower.x);
    expect(cross).toBeCloseTo(0);
  });

  it('as the octave circle, merges each note’s octaves, α at the top and going clockwise', () => {
    const circle = shapeAt(2);
    const turn = circleTurn(204);
    const α = ['α0', 'α1', 'α2', 'α3'].map((label) => place(byLabel(label).cents, turn, circle));
    for (const each of α) {
      expect(each.x).toBeCloseTo(0);
      expect(each.y).toBeCloseTo(α[0].y);
    }
    expect(α[0].y).toBeLessThan(0);

    // γ, 204 cents up, is just clockwise of α, at the top right.
    const γ = place(byLabel('γ1').cents, turn, circle);
    expect(γ.x).toBeGreaterThan(0);
    expect(γ.y).toBeLessThan(0);
  });
});
