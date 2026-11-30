import { Fragment, type ReactNode } from 'react';

import { DynamicNumber } from './DynamicNumber';
import { Footnote } from './Footnote';
import { GlossaryTerm, useTermFinder, WithoutTerms } from './glossary';
import { safeHref } from './links';
import { MathExpression } from './MathExpression';
import { withAccidentals } from './music/accidentals';
import { noteFromLatex, noteToLatex, ratioNoteFromLatex, splitNotes } from './music/noteMath';
import { NoteMention } from './NoteMention';
import { withGreekLetterTitles } from './greekLetters';
import type { RichText } from './model';
import { useReferences } from './references';
import { useStoryLinks } from './storyLinks';

/**
 * Renders a block's rich-text runs as inline content. Consecutive runs that
 * share a footnote are wrapped together, so one marker follows the whole
 * anchor even when it spans several formats.
 */
export function RichTextView({ values }: { values: RichText[] }) {
  const { footnotes } = useReferences();
  const findTerms = useTermFinder();

  return (
    <>
      {groupByFootnote(values).map((group, index) => {
        const runs = group.runs.map((run, runIndex) => <RichTextRun key={runIndex} run={run} />);
        const note = group.footnote ? footnotes[group.footnote] : undefined;

        // Runs have no IDs and never reorder within a render, so index keys are fine.
        if (!note) {
          return <Fragment key={index}>{runs}</Fragment>;
        }

        // Words with a footnote open the footnote, which links to any glossary terms among them.
        return (
          <Footnote key={index} note={<RichTextView values={note} />} terms={termsIn(group.runs, findTerms)}>
            <WithoutTerms>{runs}</WithoutTerms>
          </Footnote>
        );
      })}
    </>
  );
}

/** The glossary terms used in some runs' text, each once, in order. */
function termsIn(runs: RichText[], findTerms: ReturnType<typeof useTermFinder>): string[] {
  const text = runs
    .filter((run) => run.type === 'text' && !run.href && !run.annotations?.code)
    .map((run) => run.plain_text)
    .join('');
  const ids = findTerms(text).flatMap((part) => (typeof part === 'string' ? [] : [part.termId]));
  return [...new Set(ids)];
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
  const links = useStoryLinks();
  const findTerms = useTermFinder();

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
    // Glossary terms open their definitions. Around them, plain-text notes ("α1")
    // become KaTeX, like the ones written that way, and playable; other Greek
    // letters get their names as tooltips, and sharps and flats their symbols.
    content = findTerms(run.plain_text).map((part, index) =>
      typeof part === 'string' ? (
        <Fragment key={index}>{withNotes(part)}</Fragment>
      ) : (
        <GlossaryTerm key={index} termId={part.termId}>
          {withGreekLetterTitles(withAccidentals(part.text))}
        </GlossaryTerm>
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

  // Then the outermost layer: a link, or nothing.
  // A web link, or a link within the story (to a heading or block) as an in-page link.
  const href = safeHref(run.href) ?? links.resolve(run.href);
  if (href) {
    return <a href={href}>{content}</a>;
  }

  return content;
}

/** Text with its notes ("α1") as playable KaTeX, and the rest with Greek letters' names and accidentals. */
function withNotes(text: string): ReactNode {
  return splitNotes(text).map((part, index) =>
    typeof part === 'string' ? (
      <Fragment key={index}>{withGreekLetterTitles(withAccidentals(part))}</Fragment>
    ) : (
      <NoteMention key={index} name={part.note} expression={noteToLatex(part.note)} />
    ),
  );
}
