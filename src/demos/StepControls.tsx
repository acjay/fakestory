/**
 * The controls for a step-through: ← and → buttons, then what the current
 * step does, e.g. "Step 2 of 3: Add 702 cents to α to get β". Shared by the
 * number line and the scale generator, so steps look and work the same.
 */

import { MathText } from './MathText';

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
      <div className="demo-stepper" role="group" aria-label="Steps">
        <button type="button" aria-label="Previous step" disabled={step === 0} onClick={() => onStep(step - 1)}>
          ←
        </button>
        <button type="button" aria-label="Next step" disabled={step === stepCount - 1} onClick={() => onStep(step + 1)}>
          →
        </button>
      </div>
      <output className="demo-step-caption" aria-live="polite">
        Step {step + 1} of {stepCount}: <MathText text={caption} />
      </output>
    </div>
  );
}
