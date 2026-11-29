/**
 * Notion's own icons (as opposed to emoji), as used on callouts: drawn here
 * as inline SVG in Notion's colors, since Notion's icon images are its own.
 * Only the icons the story uses are drawn; others show nothing. Add more to
 * ICONS as the story uses them.
 */

/** Each icon's SVG path, on a 20 × 20 grid, drawn as strokes. */
const ICONS: Record<string, string> = {
  // A path that splits in two, each branch curving away and ending in an arrow.
  branch: 'M10 18.5 V12.5 C10 9.5 7.5 7.5 4.5 4.5 M10 12.5 C10 9.5 12.5 7.5 15.5 4.5 M4 9 V4 H9 M16 9 V4 H11',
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
      <svg viewBox="0 0 20 20" width="1.2em" height="1.2em">
        <path
          d={path}
          fill="none"
          stroke={COLORS[color] ?? COLORS.gray}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
