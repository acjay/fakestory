import { Fragment, type ReactNode } from 'react';

import { DynamicNumber } from './DynamicNumber';
import { Footnote } from './Footnote';
import { parseGlossaryLink, safeHref } from './links';
import { MathExpression } from './MathExpression';
import { withAccidentals } from './music/accidentals';
import { noteFromLatex, noteToLatex, ratioNoteFromLatex, splitNotes } from './music/noteMath';
import { NoteMention } from './NoteMention';
import { withGreekLetterTitles } from './greekLetters';
import type { RichText } from './model';
import { ReferencePopup } from './ReferencePopup';
import { useReferences } from './references';
import { useStoryLinks } from './storyLinks';

/**
 * Renders a block's rich-text runs as inline content. Consecutive runs that
 * share a footnote are wrapped together, so one marker follows the whole
 * anchor even when it spans several formats.
 */
export function RichTextView({ values }: { values: RichText[] }) {
  const { footnotes } = useReferences();

  return (
    <>
      {groupByFootnote(values).map((group, index) => {
        const runs = group.runs.map((run, runIndex) => <RichTextRun key={runIndex} run={run} />);
        const note = group.footnote ? footnotes[group.footnote] : undefined;

        // Runs have no IDs and never reorder within a render, so index keys are fine.
        return (
          <Fragment key={index}>
            {note ? <Footnote note={<RichTextView values={note} />}>{runs}</Footnote> : runs}
          </Fragment>
        );
      })}
    </>
  );
}

type RunGroup = { footnote?: string; runs: RichText[] };

/** Split runs into consecutive groups with the same footnote (or none). */
function groupByFootnote(values: RichText[]): RunGroup[] {
  const groups: RunGroup[] = [];

  for (const run of values) {
    const last = groups.at(-1);

    if (last && last.footnote === run.footnote) {
      last.runs.push(run);
    } else {
      groups.push({ footnote: run.footnote, runs: [run] });
    }
  }

  return groups;
}

function RichTextRun({ run }: { run: RichText }) {
  const { glossary } = useReferences();
  const links = useStoryLinks();

  // Notes become playable (not inside links, where a button can't go).
  const canPlay = !(safeHref(run.href) ?? links.resolve(run.href));

  let content: ReactNode;
  if (run.type === 'equation') {
    const expression = run.equation?.expression ?? run.plain_text;
    const note = canPlay ? noteFromLatex(expression) : null;
    const ratioNote = canPlay && !note ? ratioNoteFromLatex(expression) : null;
    content = note ? (
      <NoteMention name={note} expression={expression} />
    ) : ratioNote ? (
      // Our ratio notation, e.g. α_1^{4:3}: playable too.
      <NoteMention name={ratioNote.note} expression={expression} steps={ratioNote.steps} />
    ) : (
      <MathExpression expression={expression} />
    );
  } else if (run.dynamic) {
    // A number that follows the reader's base tone.
    content = <DynamicNumber text={run.plain_text} expression={run.dynamic} />;
  } else if (canPlay && !run.annotations?.code) {
    // Plain-text notes ("α1") as KaTeX, like the ones written that way, and playable.
    // Other Greek letters get their names as tooltips, and sharps and flats their symbols.
    content = splitNotes(run.plain_text).map((part, index) =>
      typeof part === 'string' ? (
        <Fragment key={index}>{withGreekLetterTitles(withAccidentals(part))}</Fragment>
      ) : (
        <NoteMention key={index} name={part.note} expression={noteToLatex(part.note)} />
      ),
    );
  } else if (!run.annotations?.code) {
    content = withGreekLetterTitles(withAccidentals(run.plain_text));
  } else {
    content = run.plain_text;
  }

  // Wrap in formatting tags, innermost first.
  const annotations = run.annotations ?? {};
  if (annotations.code) content = <code>{content}</code>;
  if (annotations.bold) content = <strong>{content}</strong>;
  if (annotations.italic) content = <em>{content}</em>;
  if (annotations.strikethrough) content = <s>{content}</s>;
  if (annotations.underline) content = <u>{content}</u>;

  // Then the outermost layer: a glossary popup, a plain link, or nothing.
  const termId = parseGlossaryLink(run.href);
  const term = termId ? glossary[termId] : undefined;
  if (term) {
    return <ReferencePopup label={content} title={term.name} body={term.definition} />;
  }

  // A web link, or a link within the story (to a heading or block) as an in-page link.
  const href = safeHref(run.href) ?? links.resolve(run.href);
  if (href) {
    return <a href={href}>{content}</a>;
  }

  return content;
}
