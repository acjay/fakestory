/**
 * The tone settings button a demo shows on its own page (e.g. embedded in
 * Notion): a small ♪ at the right of the demo's header bar (see DemoHeader),
 * which opens a panel to change or reset the shared tone. Its tooltip and
 * accessible name summarize the current tone. Changes apply to every demo at
 * once (see toneSettings.ts). In the story, the site header's controls menu
 * has the same settings instead.
 *
 * The panel is kept to two rows, so it fits inside short demos embedded in
 * Notion, which can't draw past the embed's frame.
 */

import { useContext } from 'react';

import { usePopup } from '../usePopup';

import { DEFAULT_TONE, TONE_LIMITS, toneStore } from '../audio/toneSettings';
import { PROFILE_LABELS, type HarmonicProfile } from '../audio/voices';
import { BaseToneField } from './BaseToneField';
import { InStoryContext } from './inStory';
import { useToneSettings } from './useToneSettings';

/** Short names for the button summary. */
const PROFILE_NAMES: Record<HarmonicProfile, string> = { sawtooth: 'sawtooth', square: 'square', triangle: 'triangle' };

export function ToneSettingsControl() {
  const tone = useToneSettings();
  // Closes on Escape or a click outside, like the story's footnotes.
  const { open, setOpen, toggle, containerRef, popupId: id } = usePopup<HTMLDivElement>();

  // In the story, the header's controls menu has these settings.
  if (useContext(InStoryContext)) {
    return null;
  }

  const summary = `Tone settings: ${tone.baseFrequency} Hz, ${PROFILE_NAMES[tone.profile]}. Applies to every demo.`;

  return (
    <div className="tone-settings" ref={containerRef}>
      <button
        type="button"
        className="tone-settings-button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        aria-label={summary}
        title={summary}
        onClick={toggle}
      >
        <span aria-hidden="true">♪</span>
      </button>

      {open && (
        <div
          id={`${id}-panel`}
          className="tone-settings-panel demo-panel"
          role="group"
          aria-label="Tone settings, shared by every demo"
        >
          <ToneSettingsFields onDone={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

/**
 * The tone settings themselves, in two rows: the base frequency; then the
 * timbre, and Reset (and Done, if given). Shared by the ♪ panel and the
 * site header's controls menu.
 */
export function ToneSettingsFields({ onDone }: { onDone?: () => void }) {
  const tone = useToneSettings();
  const store = toneStore();

  const isDefault =
    tone.baseFrequency === DEFAULT_TONE.baseFrequency &&
    tone.profile === DEFAULT_TONE.profile &&
    tone.partials === DEFAULT_TONE.partials;

  return (
    <>
      {/* Row 1: the base frequency, by slider or typed. */}
      <BaseToneField />

      {/* Row 2: the timbre, and the actions. */}
      <div className="tone-settings-row">
        <select
          aria-label="Harmonic profile"
          value={tone.profile}
          onChange={(event) => store.set({ profile: event.target.value as HarmonicProfile })}
        >
          {Object.entries(PROFILE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <select
          aria-label="Number of harmonics"
          value={tone.partials}
          onChange={(event) => store.set({ partials: Number(event.target.value) })}
        >
          {Array.from({ length: TONE_LIMITS.maxPartials }, (_, i) => i + 1).map((count) => (
            <option key={count} value={count}>
              {count} {count === 1 ? 'harmonic' : 'harmonics'}
            </option>
          ))}
        </select>

        <span className="tone-settings-actions">
          <button
            type="button"
            disabled={isDefault}
            onClick={() =>
              store.set({
                baseFrequency: DEFAULT_TONE.baseFrequency,
                profile: DEFAULT_TONE.profile,
                partials: DEFAULT_TONE.partials,
              })
            }
          >
            Reset
          </button>
          {onDone && (
            <button type="button" onClick={onDone}>
              Done
            </button>
          )}
        </span>
      </div>
    </>
  );
}
