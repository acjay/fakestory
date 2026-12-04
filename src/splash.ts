/**
 * The landing page's splash: a strand meandering from one side of the window
 * to the other, toward the front and away, in the demos' visual language. On
 * its way it heads into the back, comes around behind itself, and loops back
 * under its own path before going off the other side. Notes sit along it,
 * unlabeled, each bigger the nearer it is, in the colors of the pitch classes
 * as the story meets them, a fifth at a time.
 *
 * It's a curve in 3D, seen in perspective from a little above, at a moment
 * in time. Over time, very slowly, the notes travel along it from left to
 * right, one new note coming in at the left (and one leaving at the right)
 * every NOTE_SECONDS, and the strand's path drifts, its loop always there.
 * At time 0 it's the same every time, so that moment can be prerendered.
 */

import { colorForCents } from './music/colors';

/** The drawing's size: wide, as it spans the window, which crops its sides when narrower. */
export const SPLASH_WIDTH = 1600;
export const SPLASH_HEIGHT = 640;

/** How many notes along the part of the strand in view, about. */
const NOTE_COUNT = 12;

/** How long each note takes to move up to where the one before it was. */
export const NOTE_SECONDS = 15;

/** How finely the strand is drawn, in pieces. */
const PIECES = 280;

/** How far above the strand the view looks from, and how far the eye is from the middle. */
const TILT = (30 * Math.PI) / 180;
const EYE_DISTANCE = 1000;

/** The loop: where along the strand it starts, how long it lasts, and its radius. */
const LOOP_FROM = 0.46;
const LOOP_LENGTH = 0.32;
const LOOP_RADIUS = 280;

/**
 * How far in front of its strand a note is drawn, so the strand either side
 * of it, coming nearer or going away, stays behind it.
 */
const NOTE_DEPTH_LEAD = 60;

/** A note's and the strand's size at the middle's depth. */
const NOTE_RADIUS = 24;
const STRAND_WIDTH = 3;

/** Where the first note is, in note spacings along the strand, at time 0. */
const NOTE_OFFSET = 0.25;

type Point = { x: number; y: number; scale: number; depth: number };

export type SplashPiece =
  | { kind: 'strand'; from: Point; to: Point; width: number; depth: number }
  | { kind: 'note'; id: number; at: Point; radius: number; color: string; depth: number };

type Path = ReturnType<typeof drift>;

/**
 * How the strand's path drifts over time, in seconds: each of its measures
 * swaying around where it starts, each at its own slow pace, so the path
 * never quite repeats.
 */
function drift(seconds: number) {
  const sway = (amount: number, period: number, phase = 0) =>
    amount * (Math.sin((2 * Math.PI * seconds) / period + phase) - Math.sin(phase));

  return {
    loopFrom: LOOP_FROM + sway(0.05, 97),
    loopRadius: LOOP_RADIUS + sway(40, 71, 1),
    rise: 130 + sway(35, 83, 2),
    risePhase: sway(0.5, 113),
    nearPhase: sway(0.35, 127, 3),
    lift: sway(30, 89, 4),
  };
}

/**
 * Where the strand is, from 0 (off the left edge) to 1 (off the right), in
 * 3D: across (rightward), up, and toward the viewer, from the middle.
 */
function strandAt(t: number, path: Path): { across: number; up: number; toward: number } {
  // Drifting across the window: in from far back at the upper left, sweeping down toward the
  // front, then, after the loop, away again and off to the lower right.
  let across = -1320 + 2300 * t;
  let up = path.rise * Math.cos(Math.PI * 1.2 * t + path.risePhase) - 20 + path.lift;
  let toward = 330 * Math.sin(Math.PI * 1.3 * t - 0.5 + path.nearPhase);

  // The loop: one turn, heading away first, around behind, and forward again, under its own path.
  const turn = 2 * Math.PI * smoothstep(path.loopFrom, path.loopFrom + LOOP_LENGTH, t);
  across += path.loopRadius * Math.sin(turn);
  toward += path.loopRadius * (Math.cos(turn) - 1);
  up -= 70 * Math.sin(turn / 2);

  return { across, up, toward };
}

/** Where a point is drawn, in perspective, from a little above. */
function project({ across, up, toward }: { across: number; up: number; toward: number }): Point {
  const upInView = up * Math.cos(TILT) - toward * Math.sin(TILT);
  const towardInView = toward * Math.cos(TILT) + up * Math.sin(TILT);
  const scale = EYE_DISTANCE / (EYE_DISTANCE - towardInView);

  return {
    x: SPLASH_WIDTH / 2 + across * scale,
    y: SPLASH_HEIGHT / 2 - upInView * scale,
    scale,
    depth: towardInView,
  };
}

const inView = (point: Point) => point.x > 60 && point.x < SPLASH_WIDTH - 60;

/** The strand's points at a time, moved up or down by `shift`, and how far along it, as drawn, each is. */
function strandPoints(seconds: number, shift: number) {
  const path = drift(seconds);
  const points = Array.from({ length: PIECES + 1 }, (_, i) => {
    const point = project(strandAt(i / PIECES, path));
    return { ...point, y: point.y + shift };
  });

  const lengths = [0];
  points.slice(1).forEach((point, i) => {
    lengths.push(lengths[i] + Math.hypot(point.x - points[i].x, point.y - points[i].y));
  });

  return { points, lengths };
}

/**
 * How the drawing is placed, from its first moment, and kept as it drifts,
 * so it doesn't jump: moved up or down to center the part in view; the space
 * between notes along the strand, to fit about NOTE_COUNT of them in view;
 * and where along the strand it comes into view, where notes are counted from.
 */
const { shift, spacing, firstInView } = (() => {
  const { points, lengths } = strandPoints(0, 0);
  const ys = points.filter(inView).map((point) => point.y);
  const visibleLength = points.reduce(
    (sum, point, i) => sum + (i > 0 && inView(point) ? lengths[i] - lengths[i - 1] : 0),
    0,
  );
  return {
    shift: SPLASH_HEIGHT / 2 - (Math.min(...ys) + Math.max(...ys)) / 2,
    spacing: visibleLength / NOTE_COUNT,
    firstInView: lengths[points.findIndex(inView)],
  };
})();

/**
 * The splash's pieces at a time, in seconds, farthest first, so each is
 * drawn over what's behind it: the strand in short lengths, each as thick as
 * perspective makes it, and the notes, evenly spaced along it, moving from
 * left to right. Each note is known by its own number, which stays with it
 * as it moves, and sets its color: each note coming in is a fifth below the
 * one before it, so they read α, β, γ… from left to right.
 */
export function splashPieces(seconds = 0): SplashPiece[] {
  const { points, lengths } = strandPoints(seconds, shift);

  const pieces: SplashPiece[] = points.slice(1).map((to, i) => {
    const from = points[i];
    const scale = (from.scale + to.scale) / 2;
    return { kind: 'strand', from, to, width: STRAND_WIDTH * scale, depth: (from.depth + to.depth) / 2 };
  });

  // Each note's place along the strand: further along the longer it's been since it came in.
  const travelled = seconds / NOTE_SECONDS;
  const total = lengths.at(-1)!;
  const placeOf = (id: number) => firstInView + (travelled - id + NOTE_OFFSET) * spacing;
  const first = Math.floor(travelled + NOTE_OFFSET - (total - firstInView) / spacing);
  const last = Math.ceil(travelled + NOTE_OFFSET + firstInView / spacing);

  for (let id = first; id <= last; id++) {
    const along = placeOf(id);
    if (along < 0 || along > total) {
      continue;
    }

    // The point that far along, between the two either side of it.
    const after = Math.max(
      1,
      lengths.findIndex((length) => length >= along),
    );
    const fraction = (along - lengths[after - 1]) / (lengths[after] - lengths[after - 1] || 1);
    const at = between(points[after - 1], points[after], fraction);

    // α, β, γ… from left to right: each later note a fifth below the one before.
    const color = colorForCents(-id * 702).css;
    pieces.push({ kind: 'note', id, at, radius: NOTE_RADIUS * at.scale, color, depth: at.depth + NOTE_DEPTH_LEAD });
  }

  return pieces.sort((a, b) => a.depth - b.depth);
}

function between(a: Point, b: Point, fraction: number): Point {
  const mix = (from: number, to: number) => from + (to - from) * fraction;
  return { x: mix(a.x, b.x), y: mix(a.y, b.y), scale: mix(a.scale, b.scale), depth: mix(a.depth, b.depth) };
}

function smoothstep(from: number, to: number, t: number): number {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return x * x * (3 - 2 * x);
}
