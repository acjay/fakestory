/**
 * A single chevron, the arrow on every dial's ends (‹ ›, and ˄ ˅ where the
 * dial runs up and down or by pitch). Drawn, not typed, so it's the same
 * size and weight in every font; in the text's color.
 */

const ROTATION = { right: 0, down: 90, left: 180, up: 270 };

export function Chevron({ direction }: { direction: keyof typeof ROTATION }) {
  return (
    <svg className="dial-chevron" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <polyline points="6 3 11 8 6 13" transform={`rotate(${ROTATION[direction]} 8 8)`} />
    </svg>
  );
}
