/**
 * The reader's base tone (α1), by slider or typed: the first row of the ♪
 * tone menu, and the control in a dynamic number's note in the story.
 * Changes apply everywhere at once (see toneSettings.ts).
 */

import { useId } from 'react';

import { formatBase, TONE_LIMITS, toneStore } from '../audio/toneSettings';
import { NumberField } from './NumberField';
import { useToneSettings } from './useToneSettings';

export function BaseToneField({ label = 'Base (α1)' }: { label?: string }) {
  const tone = useToneSettings();
  const store = toneStore();
  const id = useId();

  return (
    <span className="tone-settings-frequency">
      <label htmlFor={`${id}-base`}>{label}</label>
      <input
        id={`${id}-base`}
        type="range"
        min={TONE_LIMITS.minFrequency}
        max={TONE_LIMITS.maxFrequency}
        value={tone.baseFrequency}
        aria-valuetext={`${formatBase(tone.baseFrequency)} hertz`}
        onChange={(event) => store.set({ baseFrequency: Number(event.target.value) })}
      />
      <span className="demo-number">
        <NumberField
          min={TONE_LIMITS.minFrequency}
          max={TONE_LIMITS.maxFrequency}
          value={tone.baseFrequency}
          format={formatBase}
          aria-label="Base frequency in hertz"
          onChange={(baseFrequency) => store.set({ baseFrequency })}
        />
        Hz
      </span>
    </span>
  );
}
