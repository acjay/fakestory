/**
 * A number in the story that follows the reader's base tone, e.g. "400Hz"
 * marked "base tone + octave" reads "550Hz" at a base of 275 Hz. It updates
 * live as the tone settings change (in any demo's ♪ menu). It uses the
 * footnote control without its ♪: hovering highlights the number, and
 * clicking it opens a note saying it follows the tone. If the expression
 * isn't one we understand, the author's text is shown as written.
 */

import { useToneSettings } from './demos/useToneSettings';
import { Footnote } from './Footnote';
import { expressionRatio, withFrequency } from './music/dynamicNumbers';

export function DynamicNumber({ text, expression }: { text: string; expression: string }) {
  const tone = useToneSettings();
  const ratio = expressionRatio(expression);
  if (ratio === null) {
    return text;
  }

  const note = (
    <>
      This number follows your tone setting: {expression}, at your base tone of {tone.baseFrequency} Hz. Change it with
      the ♪ in any demo.
    </>
  );

  return (
    <Footnote note={note} label="About this number" marker={false}>
      {withFrequency(text, ratio, tone.baseFrequency)}
    </Footnote>
  );
}
