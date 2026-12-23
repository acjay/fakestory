import { Fragment, type ReactNode } from 'react';

import { DynamicNumber } from './DynamicNumber';
import { Footnote } from './Footnote';
import { useTermFinder, WithoutTerms } from './glossary';
import { safeHref } from './links';
import { MathExpression } from './MathExpression';
import { noteFromLatex, ratioNoteFromLatex } from './music/noteMath';
import { NoteMention } from './NoteMention';
import type { RichText } from './model';
import { useReferences } from './references';
import { useStoryLinks } from './storyLinks';
import { findRewrites, RewrittenText, runText, type Span } from './textRewrites';

/**
 * Renders a block's rich-text runs as inline content. Consecutive runs that
 * share a footnote are wrapped together, so one marker follows the whole
 * anchor even when it spans several formats.
 *
 * In a table cell (`inTable`), every lone letter A to G names a note.
 */
export function RichTextView({ values, inTable = false }: { values: RichText[]; inTable?: boolean }) {
  const { footnotes } = useReferences();
  const findTerms = useTermFinder();
  const links = useStoryLinks();

  // What the text holds (see textRewrites.tsx), found across the whole block.
  const groups = groupByFootnote(values);
  const runs = groups.flatMap((group) =>
    group.runs.map((run) =>
      runText(run, {
        inLink: Boolean(safeHref(run.href) ?? links.resolve(run.href)),
        inFootnote: Boolean(group.footnote && footnotes[group.footnote]),
        hasUnits: Boolean(run.units),
      }),
    ),
  );
  const spans = findRewrites(runs, { findTerms, inTable });
  let runIndex = 0;

  return (
    <>
      {groups.map((group, index) => {
        const runs = group.runs.map((run, indexInGroup) => (
          <RichTextRun key={indexInGroup} run={run} spans={spans[runIndex++] ?? []} />
        ));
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

/** One run: its text, rewritten (see textRewrites.tsx), in its formatting and any link. */
function RichTextRun({ run, spans }: { run: RichText; spans: Span[] }) {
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
  } else if (!run.annotations?.code) {
    // Pitch distances in the reader's units, glossary terms, note names and Greek notes, as
    // found across the block; sharps, flats and Greek letters' names in the rest.
    content = <RewrittenText text={run.plain_text} spans={spans} />;
  } else {
    content = run.plain_text;
  }

  // Words for only one choice of pitch units are hidden from readers using the other.
  if (run.units === 'cents only' || run.units === 'octaves only') {
    content = <span className={`pitch-units-${run.units.replace(' ', '-')}`}>{content}</span>;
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
