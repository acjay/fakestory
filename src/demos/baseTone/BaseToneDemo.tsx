/**
 * The base tone demo: the reader chooses the base tone (α1) every demo and
 * note plays from, either their own, with the same control as the ♪ tone
 * menu, or concert pitch, which puts ε1 at exactly 220 Hz (A3 in the A440
 * standard), so the story's notes match their usual names from Part 4 on.
 *
 * The choice is the shared tone setting itself, so it applies everywhere at
 * once and is remembered. Which option is chosen follows the base frequency:
 * concert pitch is α1 at 173.83 Hz, set from here or anywhere else.
 * Explanations stay in the story (see the embed contract).
 */

import { useEffect, useId, useRef } from 'react';

import { CONCERT_PITCH_BASE, isConcertPitch, toneStore } from '../../audio/toneSettings';
import { DEFAULT_BASE_FREQUENCY } from '../../music/pitch';
import { BaseToneField } from '../BaseToneField';
import { DemoHeader } from '../DemoHeader';
import { MathText } from '../MathText';
import { useToneSettings } from '../useToneSettings';

import '../demo.css';
import './baseTone.css';

export function BaseToneDemo({ title }: { params: URLSearchParams; title: string }) {
  const tone = useToneSettings();
  const isConcert = isConcertPitch(tone.baseFrequency);
  const name = useId();

  // The reader's own base tone, to go back to from concert pitch.
  const ownBase = useRef(isConcert ? DEFAULT_BASE_FREQUENCY : tone.baseFrequency);
  useEffect(() => {
    if (!isConcert) {
      ownBase.current = tone.baseFrequency;
    }
  }, [tone.baseFrequency, isConcert]);

  return (
    <div className="demo base-tone">
      <DemoHeader title={title} />

      <div className="base-tone-options" role="radiogroup" aria-label="Base tone">
        <div className={`base-tone-option${isConcert ? '' : ' is-chosen'}`}>
          <label className="base-tone-choice">
            <input
              type="radio"
              name={name}
              checked={!isConcert}
              onChange={() => toneStore().set({ baseFrequency: ownBase.current })}
            />
            My own base tone
          </label>
          {/* Moving it makes it the reader's own, if it was concert pitch. */}
          <BaseToneField />
        </div>

        <label className={`base-tone-option base-tone-choice${isConcert ? ' is-chosen' : ''}`}>
          <input
            type="radio"
            name={name}
            checked={isConcert}
            onChange={() => toneStore().set({ baseFrequency: CONCERT_PITCH_BASE })}
          />
          <span>
            A440 concert pitch: set A3 = <MathText text="ε1" /> = 220 Hz
          </span>
        </label>
      </div>
    </div>
  );
}
