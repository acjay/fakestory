/**
 * Notion's own icons (as opposed to emoji), as used on callouts: drawn here
 * as inline SVG in Notion's colors, since Notion's icon images are its own.
 * Only the icons the story uses are drawn; others show nothing. Add more to
 * ICONS as the story uses them.
 */

/**
 * Each icon's SVG path, on a 24 × 24 grid, drawn as strokes. Drawings are
 * from Lucide (https://lucide.dev, ISC license).
 */
const ICONS: Record<string, string> = {
  // Lucide's "split": a path that splits in two, the arrowheads well apart.
  branch: 'M16 3h5v5 M8 3H3v5 M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3 M15 9 L21 3',
};

/** Notion's icon colors. */
const COLORS: Record<string, string> = {
  gray: '#787774',
  brown: '#9f6b53',
  orange: '#d9730d',
  yellow: '#cb912f',
  green: '#448361',
  blue: '#337ea9',
  purple: '#9065b0',
  pink: '#c14c8a',
  red: '#d44c47',
};

export function NotionIcon({ name, color = 'gray' }: { name: string; color?: string }) {
  const path = ICONS[name];
  if (!path) {
    return null;
  }

  return (
    <span className="callout-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="1.2em" height="1.2em">
        <path
          d={path}
          fill="none"
          stroke={COLORS[color] ?? COLORS.gray}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
