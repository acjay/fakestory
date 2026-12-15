/**
 * Tools for reviewing a change on a preview build before it's published, at
 * the foot of the main menu (see HeaderLinks.tsx): the build's pull request,
 * and a switch for unreleased sections.
 */

import { REVEAL_PARAMETER, revealsUnreleased } from './unreleased';

/** On a preview build, its pull request (see scripts/previewLink.ts). */
// Only the site's build defines it; elsewhere (e.g. the prerender step), there's none.
export const PREVIEW_LINK = typeof __PREVIEW_LINK__ === 'undefined' ? null : __PREVIEW_LINK__;

/**
 * Unreleased sections, on or off, like the controls menu's sound switch. It
 * goes through the address (`?unreleased`, or `?unreleased=0` to hide them
 * again), which reloads the page with them shown or hidden for the rest of
 * the tab (see unreleased.ts).
 */
export function UnreleasedSwitch() {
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
