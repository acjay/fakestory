/**
 * A single chevron, the arrow on every dial's ends (‹ ›, and ˄ ˅ where the
 * dial runs up and down or by pitch). Drawn, not typed, so it's the same
 * size and weight in every font. Wide-angled and pale, near the dial's own
 * outline, so it hints at the direction without drawing the eye.
 */

const ROTATION = { right: 0, down: 90, left: 180, up: 270 };

export function Chevron({ direction }: { direction: keyof typeof ROTATION }) {
  return (
    <svg className="dial-chevron" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <polyline points="7 2 10 8 7 14" transform={`rotate(${ROTATION[direction]} 8 8)`} />
    </svg>
  );
}
