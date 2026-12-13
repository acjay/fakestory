/**
 * The pitch distance demo: the reader chooses how the story and every demo
 * measure pitch distances, in octaves (the default) or in cents. Each choice
 * shows the same distance, our happy interval from α1 up to β1, as it would
 * read.
 *
 * The choice is the site's own setting (see pitchUnits.ts), the same as in
 * the controls menu, so it applies everywhere at once and is remembered.
 * Explanations stay in the story (see the embed contract).
 */

import { useId } from 'react';

import { formatDistance, type PitchUnits } from '../../music/pitchDistances';
import { ratioToCents } from '../../music/pitch';
import { PERFECT_FIFTH } from '../../music/pitchClasses';
import { setPitchUnits, usePitchUnits } from '../../pitchUnits';
import { DemoHeader } from '../DemoHeader';
import { MathText } from '../MathText';

import '../demo.css';
import './pitchUnits.css';

/** Our happy interval, α1 up to β1, the example for each choice. */
const FIFTH_CENTS = ratioToCents(PERFECT_FIFTH);

const CHOICES: { units: PitchUnits; label: string }[] = [
  { units: 'octaves', label: 'Octaves' },
  { units: 'cents', label: 'Cents' },
];

export function PitchUnitsDemo({ title }: { params: URLSearchParams; title: string }) {
  const chosen = usePitchUnits();
  const name = useId();

  return (
    <div className="demo pitch-units">
      <DemoHeader title={title} />

      <div className="pitch-units-options" role="radiogroup" aria-label="Pitch distance">
        {CHOICES.map(({ units, label }) => {
          // Spelled out, as the story reads: "0.585 octaves", "702 cents".
          const example = formatDistance(FIFTH_CENTS, units).replace('¢', ' cents').replace(' oct', ' octaves');
          return (
            <label key={units} className={`pitch-units-option${chosen === units ? ' is-chosen' : ''}`}>
              <input type="radio" name={name} checked={chosen === units} onChange={() => setPitchUnits(units)} />
              <span className="pitch-units-text">
                <span className="pitch-units-label">{label}</span>

                {/* The same distance in each, to compare. */}
                <span className="pitch-units-example" aria-label={`β1 is ${example} above α1`}>
                  <MathText text="β1" /> is {example} above <MathText text="α1" />
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
