/**
 * The landing page's splash: a strand meandering from one side of the window
 * to the other, toward the front and away, in the demos' visual language. On
 * its way it heads into the back, comes around behind itself, and loops back
 * under its own path before going off the other side. A dozen notes sit along
 * it, unlabeled, each bigger the nearer it is, in the colors of the pitch
 * classes as the story meets them, a fifth at a time.
 *
 * It's a curve in 3D, seen in perspective from a little above, worked out
 * once: the same every time, so it can be prerendered.
 */

import { colorForCents } from './music/colors';

/** The drawing's size: wide, as it spans the window, which crops its sides when narrower. */
export const SPLASH_WIDTH = 1600;
export const SPLASH_HEIGHT = 640;

/** How many notes along the strand. */
const NOTE_COUNT = 12;

/** How finely the strand is drawn, in pieces. */
const PIECES = 280;

/** How far above the strand the view looks from, and how far the eye is from the middle. */
const TILT = (30 * Math.PI) / 180;
const EYE_DISTANCE = 1000;

/** The loop: where along the strand it starts and ends, and its radius. */
const LOOP_FROM = 0.46;
const LOOP_TO = 0.78;
const LOOP_RADIUS = 280;

/**
 * How far in front of its strand a note is drawn, so the strand either side
 * of it, coming nearer or going away, stays behind it.
 */
const NOTE_DEPTH_LEAD = 60;

/** A note's and the strand's size at the middle's depth. */
const NOTE_RADIUS = 24;
const STRAND_WIDTH = 3;

type Point = { x: number; y: number; scale: number; depth: number };

export type SplashPiece =
  | { kind: 'strand'; from: Point; to: Point; width: number; depth: number }
  | { kind: 'note'; at: Point; radius: number; color: string; depth: number };

/**
 * Where the strand is, from 0 (off the left edge) to 1 (off the right), in
 * 3D: across (rightward), up, and toward the viewer, from the middle.
 */
function strandAt(t: number): { across: number; up: number; toward: number } {
  // Drifting across the window: in from far back at the upper left, sweeping down toward the
  // front, then, after the loop, away again and off to the lower right.
  let across = -1320 + 2300 * t;
  let up = 130 * Math.cos(Math.PI * 1.2 * t) - 20;
  let toward = 330 * Math.sin(Math.PI * 1.3 * t - 0.5);

  // The loop: one turn, heading away first, around behind, and forward again, under its own path.
  const turn = 2 * Math.PI * smoothstep(LOOP_FROM, LOOP_TO, t);
  across += LOOP_RADIUS * Math.sin(turn);
  toward += LOOP_RADIUS * (Math.cos(turn) - 1);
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

/**
 * The splash's pieces, farthest first, so each is drawn over what's behind
 * it: the strand in short lengths, each as thick as perspective makes it,
 * and the notes, spaced evenly along the strand where it's in view.
 */
export function splashPieces(): SplashPiece[] {
  const projected = Array.from({ length: PIECES + 1 }, (_, i) => project(strandAt(i / PIECES)));

  // Centered up and down on the part in view.
  const inView = (point: Point) => point.x > 60 && point.x < SPLASH_WIDTH - 60;
  const ys = projected.filter(inView).map((point) => point.y);
  const shift = SPLASH_HEIGHT / 2 - (Math.min(...ys) + Math.max(...ys)) / 2;
  const points = projected.map((point) => ({ ...point, y: point.y + shift }));

  const pieces: SplashPiece[] = points.slice(1).map((to, i) => {
    const from = points[i];
    const scale = (from.scale + to.scale) / 2;
    return { kind: 'strand', from, to, width: STRAND_WIDTH * scale, depth: (from.depth + to.depth) / 2 };
  });

  // How far along the strand each point is, as drawn, to space the notes evenly where it's in view.
  const lengths = [0];
  points.slice(1).forEach((point, i) => {
    const step = inView(point) ? Math.hypot(point.x - points[i].x, point.y - points[i].y) : 0;
    lengths.push(lengths[i] + step);
  });
  const total = lengths.at(-1)!;

  for (let n = 0; n < NOTE_COUNT; n++) {
    const wanted = ((n + 0.25) / NOTE_COUNT) * total;
    const at = points[lengths.findIndex((length) => length >= wanted)];

    // α, β, γ…: each a fifth above the last.
    const color = colorForCents(n * 702).css;
    pieces.push({ kind: 'note', at, radius: NOTE_RADIUS * at.scale, color, depth: at.depth + NOTE_DEPTH_LEAD });
  }

  return pieces.sort((a, b) => a.depth - b.depth);
}

function smoothstep(from: number, to: number, t: number): number {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return x * x * (3 - 2 * x);
}
