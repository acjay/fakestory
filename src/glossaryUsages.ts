/**
 * Where each glossary term is used in the story, for the glossary page: every
 * sentence a term appears in, with the page it's on. Found the way the reader
 * finds terms to link (src/glossary.tsx), in the same text: a paragraph's
 * words, not its headings, links, code or math. Only pages a reader can see
 * count, so sections left out (unreleased) don't.
 *
 * The sentence where a term's glossary comment is anchored comes first: by
 * convention, that's where the story introduces it. There, the term counts
 * even in a link, which the reader leaves as it is.
 */

import { termFinder } from './glossary';
import type { Block, GlossaryEntry, RichText } from './model';
import { pageHref, type SectionPage } from './sectionPages';
import { isLeftOut, UNRELEASED_BLOCK } from './unreleased';

/** A stretch of a sentence, by where it starts and ends in it. */
type Range = { start: number; end: number };

export type TermUsage = {
  /** The page it's on, and that page's title and part (none for a part's own page). */
  pageId: string;
  pageTitle: string;
  partTitle: string | null;

  /** The sentence, where the term's uses are in it, and its math (TeX, shown with KaTeX). */
  sentence: string;
  uses: Range[];
  math: (Range & { expression: string })[];

  /** Whether this is where the story introduces the term: its glossary comment's sentence. */
  isIntroduction: boolean;
};

/** Each term's usages, by term ID: where it's introduced first, then in story order. */
export function glossaryUsages(
  pages: SectionPage[],
  glossary: Record<string, GlossaryEntry>,
): Map<string, TermUsage[]> {
  const find = termFinder(glossary);
  const usages = new Map<string, TermUsage[]>();

  // The terms introduced in each block, by its ID without dashes, as Notion IDs come both ways.
  const introducedIn = new Map<string, string[]>();
  for (const [termId, entry] of Object.entries(glossary)) {
    if (entry.introducedIn) {
      const blockId = normalizeId(entry.introducedIn);
      introducedIn.set(blockId, [...(introducedIn.get(blockId) ?? []), termId]);
    }
  }
  const introduced = new Set<string>();

  // Each use of a term in some of a block's text, by where it is in the whole.
  const usesIn = (spans: TextSpan[]) =>
    spans.flatMap(({ start, text }) => {
      let at = start;
      return find(text).flatMap((part) => {
        const partStart = at;
        at += (typeof part === 'string' ? part : part.text).length;
        return typeof part === 'string' ? [] : [{ termId: part.termId, start: partStart, end: at }];
      });
    });

  const addUsages = (block: Block, page: SectionPage) => {
    const { text, spans, linked, math } = textOf(block);

    // Uses where the reader links them, and where a term is introduced, in links too.
    const introducedHere = introducedIn.get(normalizeId(block.id)) ?? [];
    const uses = [...usesIn(spans), ...usesIn(linked).filter((use) => introducedHere.includes(use.termId))].sort(
      (a, b) => a.start - b.start,
    );
    if (uses.length === 0) {
      return;
    }

    // One usage per sentence for each term in it.
    for (const sentence of sentencesOf(text)) {
      const within = <T extends Range>(range: T) => range.start >= sentence.start && range.end <= sentence.end;
      const relative = <T extends Range>(range: T): T => ({
        ...range,
        start: range.start - sentence.start,
        end: range.end - sentence.start,
      });

      const inSentence = uses.filter(within);
      for (const termId of new Set(inSentence.map((use) => use.termId))) {
        const isIntroduction = introducedHere.includes(termId) && !introduced.has(termId);
        if (isIntroduction) {
          introduced.add(termId);
        }

        const list = usages.get(termId) ?? [];
        list.push({
          pageId: page.id,
          pageTitle: page.title,
          partTitle: page.partTitle,
          sentence: sentence.text,
          uses: inSentence.filter((use) => use.termId === termId).map(({ start, end }) => relative({ start, end })),
          math: math.filter(within).map(relative),
          isIntroduction,
        });
        usages.set(termId, list);
      }
    }
  };

  const visit = (blocks: Block[], page: SectionPage) => {
    for (const block of blocks) {
      if (isLeftOut(block)) {
        continue;
      }
      if (hasTerms(block)) {
        addUsages(block, page);
      }
      visit(block.children ?? [], page);
    }
  };
  for (const page of pages) {
    visit(page.blocks, page);
  }

  // Where each term is introduced, first.
  for (const list of usages.values()) {
    list.sort((a, b) => Number(b.isIntroduction) - Number(a.isIntroduction));
  }
  return usages;
}

/** Text blocks whose words can link to terms: not headings (see BlockView), nor our own callouts. */
function hasTerms(block: Block): boolean {
  return !block.type.startsWith('heading_') && block.type !== UNRELEASED_BLOCK && richTextOf(block).length > 0;
}

function richTextOf(block: Block): RichText[] {
  const data = block[block.type] as { rich_text?: RichText[] } | undefined;
  return data?.rich_text ?? [];
}

type TextSpan = { start: number; text: string };

/**
 * A block's text, and where in it: the runs where the reader links terms
 * (plain text, not links, code, math or numbers that follow the base tone),
 * the linked runs, and the math.
 */
function textOf(block: Block): {
  text: string;
  spans: TextSpan[];
  linked: TextSpan[];
  math: (Range & { expression: string })[];
} {
  let text = '';
  const spans: TextSpan[] = [];
  const linked: TextSpan[] = [];
  const math: (Range & { expression: string })[] = [];

  for (const run of richTextOf(block)) {
    const start = text.length;
    if (run.type === 'equation') {
      const expression = run.equation?.expression ?? run.plain_text;
      math.push({ start, end: start + run.plain_text.length, expression });
    } else if (run.type === 'text' && !run.annotations?.code && !run.dynamic) {
      (run.href ? linked : spans).push({ start, text: run.plain_text });
    }
    text += run.plain_text;
  }
  return { text, spans, linked, math };
}

/** A text's sentences, trimmed, with where each is in it. */
export function sentencesOf(text: string): (Range & { text: string })[] {
  const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });

  return [...segmenter.segment(text)].flatMap(({ segment, index }) => {
    const leading = segment.length - segment.trimStart().length;
    const trimmed = segment.trim();
    return trimmed ? [{ text: trimmed, start: index + leading, end: index + leading + trimmed.length }] : [];
  });
}

/**
 * The address of a usage: its page, and a text fragment for its sentence, so
 * browsers that know them scroll to it and highlight it; others open the page.
 * Found by the words at its start and end (a few of each, if it's long), not
 * its math, which reads differently on the page than in its TeX.
 */
export function usageHref(usage: TermUsage): string {
  // The sentence's words between its math.
  const stretches: string[] = [];
  let at = 0;
  for (const { start, end } of [...usage.math, { start: usage.sentence.length, end: usage.sentence.length }]) {
    const stretch = usage.sentence.slice(at, start).trim();
    if (stretch) {
      stretches.push(stretch);
    }
    at = end;
  }

  const href = pageHref(usage.pageId);
  if (stretches.length === 0) {
    return href;
  }

  // One stretch short enough: the whole of it; otherwise the first words and the last.
  const first = stretches[0].split(/\s+/);
  const last = stretches.at(-1)!.split(/\s+/);
  const fragment =
    stretches.length === 1 && first.length <= 8
      ? encodeFragmentText(stretches[0])
      : `${encodeFragmentText(first.slice(0, 4).join(' '))},${encodeFragmentText(last.slice(-4).join(' '))}`;
  return `${href}#:~:text=${fragment}`;
}

/** Text in a text fragment: encoded, with the characters that mean something there ("-", ",", "&") too. */
function encodeFragmentText(text: string): string {
  return encodeURIComponent(text).replace(/-/g, '%2D');
}

function normalizeId(id: string): string {
  return id.replaceAll('-', '').toLowerCase();
}
