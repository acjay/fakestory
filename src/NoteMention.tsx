/**
 * A note named in the story, like α1, shown as KaTeX (the same way however
 * the author wrote it, e.g. ε as \varepsilon) and playable: clicking
 * it plays the note in the reader's tone, and it pulses while it sounds,
 * like notes in the demos. Hovering highlights it, as for footnotes.
 */

import { MathExpression } from './MathExpression';
import { noteToLatex } from './music/noteMath';
import { noteFrequency, parseNote } from './music/notes';
import { useNotePlayer } from './demos/useNotePlayer';

export function NoteMention({ name, expression }: { name: string; expression: string }) {
  const { tone, playing, play } = useNotePlayer();
  const note = parseNote(name);
  if (!note) {
    return <MathExpression expression={expression} />;
  }

  const frequency = noteFrequency(note, tone.baseFrequency);
  const isPlaying = playing !== null;

  return (
    <button
      type="button"
      className={`note-mention${isPlaying ? ' is-sounding' : ''}`}
      aria-label={`Play ${name}, ${Math.round(frequency * 10) / 10} hertz`}
      aria-pressed={isPlaying}
      onClick={() => void play(frequency, { id: name, text: `Playing ${name}` })}
    >
      {/* Drawn from the note, so every mention looks the same however it was written. */}
      <MathExpression expression={noteToLatex(name)} />
    </button>
  );
}
