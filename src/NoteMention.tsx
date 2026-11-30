/**
 * A note named in the story, like α1, shown as KaTeX (the same way however
 * the author wrote it, e.g. ε as \varepsilon) and playable: clicking
 * it plays the note in the reader's tone, and it pulses while it sounds,
 * like notes in the demos. Hovering highlights it, as for footnotes.
 *
 * A note reached by ratios, like α_1^{4:3} (see `ratioNoteFromLatex`), plays
 * that note, and is shown as written, superscript and all.
 */

import { MathExpression } from './MathExpression';
import { noteToLatex, type RatioStep } from './music/noteMath';
import { noteFrequency, parseNote } from './music/notes';
import { useNotePlayer } from './demos/useNotePlayer';

export function NoteMention({
  name,
  expression,
  steps = [],
}: {
  name: string;
  expression: string;
  steps?: RatioStep[];
}) {
  const { tone, playing, play } = useNotePlayer();
  const note = parseNote(name);
  if (!note) {
    return <MathExpression expression={expression} />;
  }

  const frequency = steps.reduce(
    (current, [above, below]) => (current * above) / below,
    noteFrequency(note, tone.baseFrequency),
  );
  const isPlaying = playing !== null;

  // What's played, for screen readers and the status: "α1", or "α1 raised by 4:3, then 3:2".
  const spoken =
    steps.length > 0 ? `${name} raised by ${steps.map(([above, below]) => `${above}:${below}`).join(', then ')}` : name;

  return (
    <button
      type="button"
      className={`note-mention${isPlaying ? ' is-sounding' : ''}`}
      aria-label={`Play ${spoken}, ${Math.round(frequency * 10) / 10} hertz`}
      aria-pressed={isPlaying}
      onClick={() => void play(frequency, { id: spoken, text: `Playing ${spoken}` })}
    >
      {/* A plain note is drawn from the note, so every mention looks the same however it was
          written; one reached by ratios as written. */}
      <MathExpression expression={steps.length > 0 ? expression : noteToLatex(name)} />
    </button>
  );
}
