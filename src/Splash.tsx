/**
 * The landing page's splash (see splash.ts): behind the title, from edge to
 * edge of the window, faded so the title reads over it. Only decoration.
 */

import { useMemo } from 'react';

import { SPLASH_HEIGHT, SPLASH_WIDTH, splashPieces } from './splash';

export function Splash() {
  const pieces = useMemo(splashPieces, []);

  return (
    <svg
      className="splash"
      viewBox={`0 0 ${SPLASH_WIDTH} ${SPLASH_HEIGHT}`}
      // Filling the window's width, and cropped at the sides when it's narrow.
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      {pieces.map((piece, i) =>
        piece.kind === 'strand' ? (
          <line
            key={i}
            className="splash-strand"
            x1={piece.from.x.toFixed(1)}
            y1={piece.from.y.toFixed(1)}
            x2={piece.to.x.toFixed(1)}
            y2={piece.to.y.toFixed(1)}
            strokeWidth={piece.width.toFixed(2)}
          />
        ) : (
          <circle
            key={i}
            className="splash-note"
            cx={piece.at.x.toFixed(1)}
            cy={piece.at.y.toFixed(1)}
            r={piece.radius.toFixed(1)}
            fill={piece.color}
            strokeWidth={(piece.radius / 6).toFixed(1)}
          />
        ),
      )}
    </svg>
  );
}
