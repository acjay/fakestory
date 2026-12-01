/**
 * The dev menu, only on preview builds: tools for reviewing a change before
 * it's published, kept out of readers' way. It links back to the build's
 * pull request, and switches unreleased sections on and off.
 */

import { useEffect, useState } from 'react';

import { HeaderMenu } from './HeaderMenu';
import { REVEAL_PARAMETER, revealsUnreleased } from './unreleased';

/** On a preview build, its pull request (see scripts/previewLink.ts). */
// Only the site's build defines it; elsewhere (e.g. the prerender step), there's none.
const PREVIEW_LINK = typeof __PREVIEW_LINK__ === 'undefined' ? null : __PREVIEW_LINK__;

export function DevMenu() {
  // Shown once the page's script runs: pages drawn ahead of time have no dev menu,
  // so the first render here must match them.
  const [isShown, setShown] = useState(false);
  useEffect(() => setShown(PREVIEW_LINK !== null), []);

  if (!isShown || !PREVIEW_LINK) {
    return null;
  }

  return (
    <HeaderMenu label="Dev" icon={<DevIcon />}>
      {(close) => <DevPanel preview={PREVIEW_LINK} onFollow={close} />}
    </HeaderMenu>
  );
}

/** The dev menu's panel: the pull request, then the switch. */
export function DevPanel({ preview, onFollow }: { preview: NonNullable<typeof PREVIEW_LINK>; onFollow?: () => void }) {
  return (
    <div className="dev-panel">
      <ul className="header-menu-list">
        <li>
          <a href={preview.url} className="header-menu-item" onClick={onFollow}>
            <span className="header-menu-item-icon">
              <PullRequestIcon />
            </span>
            {preview.label}
          </a>
        </li>
      </ul>
      <UnreleasedSwitch />
    </div>
  );
}

/**
 * Unreleased sections, on or off, like the controls menu's sound switch. It
 * goes through the address (`?unreleased`, or `?unreleased=0` to hide them
 * again), which reloads the page with them shown or hidden for the rest of
 * the tab (see unreleased.ts).
 */
function UnreleasedSwitch() {
  const shown = revealsUnreleased();

  const show = (on: boolean) => {
    if (on === shown) {
      return;
    }
    // The address's other parameters stay; this one becomes "unreleased" or "unreleased=0".
    const others = new URLSearchParams(location.search);
    others.delete(REVEAL_PARAMETER);
    const search = [others.toString(), on ? REVEAL_PARAMETER : `${REVEAL_PARAMETER}=0`].filter(Boolean).join('&');
    location.assign(`${location.pathname}?${search}${location.hash}`);
  };

  return (
    // In the demos' styles, as the controls menu is, for the same On and Off buttons.
    <div className="demo controls-row dev-unreleased">
      <span className="controls-label" id="dev-unreleased-label">
        Unreleased sections
      </span>
      <div className="demo-segmented demo-segmented-compact" role="group" aria-labelledby="dev-unreleased-label">
        {[true, false].map((on) => (
          <button key={String(on)} type="button" aria-pressed={shown === on} onClick={() => show(on)}>
            {on ? 'On' : 'Off'}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A wrench, from Lucide (ISC). */
function DevIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    </svg>
  );
}

/** Two branches merging, from Lucide's "git-pull-request" (ISC). */
function PullRequestIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="18" cy="18" r="3" />
      <circle cx="6" cy="6" r="3" />
      <path d="M13 6h3a2 2 0 0 1 2 2v7" />
      <line x1="6" x2="6" y1="9" y2="21" />
    </svg>
  );
}
