import { accidentalSymbols } from './music/letterNotes';

/**
 * A standard note name in the story's text, like "C" or "F♯": its letter in
 * the math italic of the Greek note names, so it reads as a note rather than
 * a word. Any sharps or flats follow in the text's own font.
 */
export function NoteName({ letter, accidental }: { letter: string; accidental: string }) {
  return (
    <span className="note-name">
      <span className="note-name-letter">{letter}</span>
      {accidentalSymbols(accidental)}
    </span>
  );
}
