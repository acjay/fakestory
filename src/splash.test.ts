import { describe, expect, it } from 'vitest';

import { NOTE_SECONDS, SPLASH_WIDTH, splashPieces, type SplashPiece } from './splash';

type Note = Extract<SplashPiece, { kind: 'note' }>;
const notesAt = (seconds: number) => splashPieces(seconds).filter((each): each is Note => each.kind === 'note');
const inView = (note: Note) => note.at.x > 0 && note.at.x < SPLASH_WIDTH;

describe('the landing page’s splash', () => {
  const pieces = splashPieces();
  const notes = notesAt(0).filter(inView);

  it('starts with about a dozen notes in view, none overlapping another', () => {
    expect(notes.length).toBeGreaterThanOrEqual(11);
    expect(notes.length).toBeLessThanOrEqual(13);
    for (const each of notes) {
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

  it('moves each note slowly along the strand, toward the right on the whole', () => {
    const later = notesAt(NOTE_SECONDS * 3);
    const moved = notes.filter((each) => later.some((note) => note.id === each.id));
    const rightward = moved.filter((each) => later.find((note) => note.id === each.id)!.at.x > each.at.x);
    expect(rightward.length).toBeGreaterThan(moved.length / 2);

    // A second later, nothing has moved far.
    const soon = notesAt(1);
    for (const each of notes) {
      const then = soon.find((note) => note.id === each.id)!;
      expect(Math.hypot(then.at.x - each.at.x, then.at.y - each.at.y)).toBeLessThan(20);
    }
  });

  it('brings a new note in every so often, a fifth below the last', () => {
    const ids = (seconds: number) => notesAt(seconds).map((each) => each.id);
    expect(Math.max(...ids(NOTE_SECONDS))).toBe(Math.max(...ids(0)) + 1);
  });
});
