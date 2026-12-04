import { describe, expect, it } from 'vitest';

import { SPLASH_WIDTH, splashPieces } from './splash';

describe('the landing page’s splash', () => {
  const pieces = splashPieces();
  const notes = pieces.flatMap((each) => (each.kind === 'note' ? [each] : []));

  it('has a dozen notes, in view, none overlapping another', () => {
    expect(notes).toHaveLength(12);
    for (const each of notes) {
      expect(each.at.x).toBeGreaterThan(0);
      expect(each.at.x).toBeLessThan(SPLASH_WIDTH);
      for (const other of notes.filter((note) => note !== each)) {
        expect(Math.hypot(each.at.x - other.at.x, each.at.y - other.at.y)).toBeGreaterThan(each.radius + other.radius);
      }
    }
  });

  it('draws nearer notes bigger, and everything farthest first', () => {
    const byDepth = [...notes].sort((a, b) => a.depth - b.depth);
    expect(byDepth[0].radius).toBeLessThan(byDepth.at(-1)!.radius);
    expect(pieces.every((each, i) => i === 0 || each.depth >= pieces[i - 1].depth)).toBe(true);
  });
});
