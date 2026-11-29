/**
 * A number in the story that follows the reader's base tone, e.g. "400Hz"
 * marked "base tone + octave" reads "550Hz" at a base of 275 Hz. It updates
 * live as the tone settings change (in any demo's ♪ menu), and a dotted
 * underline and tooltip say that it does. If the expression isn't one we
 * understand, the author's text is shown as written.
 */

import { useToneSettings } from './demos/useToneSettings';
import { expressionRatio, withFrequency } from './music/dynamicNumbers';

export function DynamicNumber({ text, expression }: { text: string; expression: string }) {
  const tone = useToneSettings();
  const ratio = expressionRatio(expression);
  if (ratio === null) {
    return text;
  }

  return (
    <span className="dynamic-number" title={`Follows your tone setting (${expression})`}>
      {withFrequency(text, ratio, tone.baseFrequency)}
    </span>
  );
}
