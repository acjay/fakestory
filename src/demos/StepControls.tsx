/**
 * The controls for a step-through, in the note stepper's style: one rounded
 * track with chevrons either side of where you are, "2 of 4", then what the
 * current step does beside it, e.g. "Add 702 cents to α to get β". Shared by
 * the number line and the scale generator, so steps look and work the same.
 */

import { MathText } from './MathText';
import { Chevron } from './Chevron';

export function StepControls({
  step,
  stepCount,
  caption,
  onStep,
}: {
  /** The current step, from 0. */
  step: number;

  stepCount: number;

  /** What the current step says, without its number. */
  caption: string;

  onStep: (step: number) => void;
}) {
  return (
    <div className="demo-steps">
      <div className="step-dial" role="group" aria-label="Steps">
        <button
          type="button"
          className="step-dial-shift"
          aria-label="Previous step"
          disabled={step === 0}
          onClick={() => onStep(step - 1)}
        >
          <Chevron direction="left" />
        </button>
        <span className="step-dial-current" aria-hidden="true">
          {step + 1} of {stepCount}
        </span>
        <button
          type="button"
          className="step-dial-shift"
          aria-label="Next step"
          disabled={step === stepCount - 1}
          onClick={() => onStep(step + 1)}
        >
          <Chevron direction="right" />
        </button>
      </div>

      {/* The step's number is in the dial for the eye; screen readers hear it with the caption. */}
      <output className="demo-step-caption" aria-live="polite">
        <span className="demo-visually-hidden">
          Step {step + 1} of {stepCount}:{' '}
        </span>
        <MathText text={caption} />
      </output>
    </div>
  );
}
