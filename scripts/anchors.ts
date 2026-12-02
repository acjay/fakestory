/**
 * Comment anchors: which words in the block tree each Notion comment is on.
 *
 * Notion's block API doesn't say which words a comment is attached to, but the
 * page Markdown does, by wrapping them in a span:
 *
 *   As they say, <span discussion-urls="discussion://PAGE/BLOCK/DISCUSSION">“the map…”</span>
 *
 * So the import:
 *
 *   1. `findAnchors`: finds every commented span in the page Markdown;
 *   2. reads the comments as annotations (scripts/annotations.ts);
 *   3. `markAnchor`: marks each annotation's words in the block tree, splitting
 *      rich-text runs where an anchor starts or ends mid-run.
 *
 * The block tree stays the source of truth; Markdown is only used to locate
 * anchors. Anything that can't be matched is reported, never silently dropped.
 * Problems mention IDs only, never story text, so they're safe to print.
 */

import type { Block, RichText } from '../src/model.ts';
import { withExamples } from '../src/regex.ts';

// ---------------------------------------------------------------------------
// 1. Find anchors in the page Markdown
// ---------------------------------------------------------------------------

/** A commented span found in the page Markdown. */
export type MarkdownAnchor = {
  /** The block containing the span (normalized ID). */
  blockId: string;

  /** Every discussion attached to the span (normalized IDs). */
  discussionIds: string[];

  /** The span's text, with Markdown syntax removed. */
  text: string;

  /**
   * How many times `text` appears earlier in the same paragraph. Used to pick
   * the right match when a phrase repeats within a block.
   */
  occurrence: number;
};

/** A span's opening or closing tag, with its attributes. */
const SPAN_TAG = withExamples(/<(?<slash>\/?)span\b(?<attributes>[^>]*)>/g, {
  matches: {
    'As they say, <span discussion-urls="discussion://p/b/d">': {
      slash: '',
      attributes: ' discussion-urls="discussion://p/b/d"',
    },
    '“the map”</span>': { slash: '/', attributes: '' },
  },
  rejects: ['<spanner>', '<b>bold</b>'],
});

/** The discussions a span's comments are in, comma-separated. */
const DISCUSSION_URLS_ATTRIBUTE = withExamples(/\bdiscussion-urls="(?<urls>[^"]*)"/, {
  matches: {
    ' color="blue" discussion-urls="discussion://p/b/d1,discussion://p/b/d2"': {
      urls: 'discussion://p/b/d1,discussion://p/b/d2',
    },
  },
  rejects: [' color="blue"', ' data-discussion-urls-x="y"'],
});

/** One discussion's address: its page, its block and its own ID. */
const DISCUSSION_URL = withExamples(/^discussion:\/\/(?<page>[^/]+)\/(?<block>[^/]+)\/(?<discussion>[^/]+)$/, {
  matches: {
    'discussion://965fc5b8/10d5fa8f/20d5fa8f': { page: '965fc5b8', block: '10d5fa8f', discussion: '20d5fa8f' },
  },
  rejects: ['discussion://page/block', 'https://notion.so/page/block/discussion', 'discussion://p/b/d/extra'],
});

/** A Markdown link, keeping its text: [text](url). */
const MARKDOWN_LINK = withExamples(/\[(?<text>[^\]]*)\]\([^)]*\)/g, {
  matches: { 'see [the map](https://example.com) here': { text: 'the map' }, '[](x)': { text: '' } },
  rejects: ['[not a link]', '(just brackets)'],
});

export function findAnchors(markdown: string): MarkdownAnchor[] {
  const anchors: MarkdownAnchor[] = [];

  // Spans can nest (e.g. a colored span inside a commented one), so track
  // open tags on a stack and pair each closing tag with its opener.
  const open: { attributes: string; tagStart: number; contentStart: number }[] = [];

  for (const match of markdown.matchAll(SPAN_TAG)) {
    const [tag] = match;
    const { slash, attributes } = match.groups!;

    if (!slash) {
      open.push({ attributes, tagStart: match.index, contentStart: match.index + tag.length });
      continue;
    }

    const opener = open.pop();
    const urls = opener?.attributes.match(DISCUSSION_URLS_ATTRIBUTE)?.groups?.urls;
    if (!opener || !urls) {
      continue;
    }

    const discussions = urls.split(',').map(parseDiscussionUrl);
    const blockId = discussions.find((discussion) => discussion)?.blockId;
    if (!blockId) {
      continue;
    }

    const text = markdownToPlainText(markdown.slice(opener.contentStart, match.index));
    const before = markdownToPlainText(markdown.slice(paragraphStart(markdown, opener.tagStart), opener.tagStart));

    anchors.push({
      blockId,
      discussionIds: discussions.flatMap((discussion) => (discussion ? [discussion.discussionId] : [])),
      text,
      occurrence: countOccurrences(before, text),
    });
  }

  return anchors;
}

/** Parse `discussion://PAGE/BLOCK/DISCUSSION`. */
function parseDiscussionUrl(url: string): { blockId: string; discussionId: string } | null {
  const match = url.trim().match(DISCUSSION_URL);
  if (!match?.groups) {
    return null;
  }

  return { blockId: normalizeId(match.groups.block), discussionId: normalizeId(match.groups.discussion) };
}

/**
 * Where the paragraph containing `index` starts: just after the previous line
 * break, skipping over hard line breaks (a backslash at the end of a line),
 * which stay within one block.
 */
function paragraphStart(markdown: string, index: number): number {
  let start = markdown.lastIndexOf('\n', index - 1);

  while (start > 0 && markdown[start - 1] === '\\') {
    start = markdown.lastIndexOf('\n', start - 2);
  }

  return start + 1;
}

/**
 * Reduce Notion-flavored Markdown to the text a reader sees, so it can be
 * compared with the block's rich-text `plain_text`. Only inline syntax matters
 * here: anchors never span blocks.
 */
export function markdownToPlainText(markdown: string): string {
  const withoutMarkup = markdown
    // Links keep their text: [text](url) → text
    .replace(MARKDOWN_LINK, '$<text>')
    // Tags (<span>, <b>, <mention>, …) are dropped; their contents stay.
    .replace(/<[^>]+>/g, '');

  // Drop emphasis, code and math delimiters, keeping escaped characters.
  let plain = '';
  for (let i = 0; i < withoutMarkup.length; i++) {
    const char = withoutMarkup[i];

    if (char === '\\' && i + 1 < withoutMarkup.length) {
      plain += withoutMarkup[++i];
    } else if (char === '*' || char === '`' || char === '$') {
      continue;
    } else if (char === '~' && withoutMarkup[i + 1] === '~') {
      i++;
    } else {
      plain += char;
    }
  }

  return decodeEntities(plain);
}

function decodeEntities(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

// ---------------------------------------------------------------------------
// 2. Comments (read as annotations: see scripts/annotations.ts)
// ---------------------------------------------------------------------------

/** The parts of a Notion comment we use. */
export type NotionComment = {
  discussion_id: string;
  created_time: string;
  rich_text: RichText[];
};

/** The earliest comment in each discussion, by discussion ID: the one that says what it is. */
export function firstComments<Comment extends NotionComment>(comments: Comment[]): Map<string, Comment> {
  const first = new Map<string, Comment>();
  for (const comment of comments) {
    const id = normalizeId(comment.discussion_id);
    const current = first.get(id);

    if (!current || comment.created_time < current.created_time) {
      first.set(id, comment);
    }
  }
  return first;
}

/** Runs without their first `count` characters, e.g. an annotation's "Footnote: ". */
export function removeLeadingCharacters(runs: RichText[], count: number): RichText[] {
  const result: RichText[] = [];
  let remaining = count;

  for (const run of runs) {
    if (remaining <= 0) {
      result.push(run);
    } else if (run.plain_text.length <= remaining) {
      remaining -= run.plain_text.length;
    } else {
      result.push(splitRun(run, remaining)[1]);
      remaining = 0;
    }
  }

  return result;
}

// ---------------------------------------------------------------------------
// 3. Mark anchored text in the block tree
// ---------------------------------------------------------------------------

/**
 * Mark the text an anchor covers in its block with an annotation's ID,
 * splitting runs at its edges. Returns a problem, or null once marked.
 */
export function markAnchor(block: Block | undefined, anchor: MarkdownAnchor, id: string): string | null {
  if (!block) {
    return 'block not found.';
  }

  const slots = textSlots(block);
  if (slots.length === 0) {
    return `block type "${block.type}" has no rich text.`;
  }
  if (!anchor.text) {
    return 'anchored text not found in the block.';
  }

  // Find the right occurrence of the anchored text. Matches are counted in
  // order across the block's slots (e.g. a table row's cells), but a single
  // match never crosses from one slot into the next.
  let remaining = anchor.occurrence;
  for (const slot of slots) {
    const text = slot.runs.map((run) => run.plain_text).join('');
    const matches = countOccurrences(text, anchor.text);

    if (remaining >= matches) {
      remaining -= matches;
      continue;
    }

    const start = nthIndexOf(text, anchor.text, remaining);
    slot.replace(markRuns(slot.runs, start, start + anchor.text.length, id));
    return null;
  }

  return 'anchored text not found in the block.';
}

/** A rich-text array somewhere inside a block, with a way to replace it. */
type TextSlot = { runs: RichText[]; replace: (runs: RichText[]) => void };

/**
 * Where a block keeps its text. Most blocks have one `rich_text` array; a
 * table row has one per cell; and a table holds its rows' cells, in case
 * Notion attributes an anchor to the table rather than to the row.
 */
function textSlots(block: Block): TextSlot[] {
  if (block.type === 'table') {
    return (block.children ?? []).flatMap(textSlots);
  }

  if (block.type === 'table_row') {
    const cells = (block.table_row as { cells?: RichText[][] } | undefined)?.cells ?? [];
    return cells.map((runs, index) => ({ runs, replace: (updated) => (cells[index] = updated) }));
  }

  const data = block[block.type] as { rich_text?: RichText[] } | undefined;
  if (!data?.rich_text) {
    return [];
  }
  return [{ runs: data.rich_text, replace: (updated) => (data.rich_text = updated) }];
}

/** Split runs at an anchor's edges and add the annotation's ID to every run inside it. */
function markRuns(runs: RichText[], start: number, end: number, id: string): RichText[] {
  const split = splitRunsAt(splitRunsAt(runs, start), end);

  let offset = 0;
  return split.map((run) => {
    const runStart = offset;
    offset += run.plain_text.length;

    const overlapsAnchor = runStart < end && offset > start;
    const ids = run.annotation_ids ?? [];
    return overlapsAnchor && !ids.includes(id) ? { ...run, annotation_ids: [...ids, id] } : run;
  });
}

/**
 * Split whichever run contains `offset`, so a run boundary falls exactly
 * there. Only text runs can be split; an equation or mention is kept whole, so
 * an anchor that starts or ends inside one covers the entire run.
 */
function splitRunsAt(runs: RichText[], offset: number): RichText[] {
  const result: RichText[] = [];
  let position = 0;

  for (const run of runs) {
    const runStart = position;
    position += run.plain_text.length;

    const isInside = offset > runStart && offset < position;
    if (isInside && run.type === 'text') {
      result.push(...splitRun(run, offset - runStart));
    } else {
      result.push(run);
    }
  }

  return result;
}

/** Split a text run into two at a character offset, keeping its formatting and link. */
function splitRun(run: RichText, at: number): [RichText, RichText] {
  const piece = (from: number, to?: number): RichText => ({
    ...run,
    plain_text: run.plain_text.slice(from, to),
    ...(run.text ? { text: { ...run.text, content: run.text.content.slice(from, to) } } : {}),
  });

  return [piece(0, at), piece(at)];
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** Notion IDs appear both with and without dashes. */
export function normalizeId(id: string): string {
  return id.replace(/-/g, '').toLowerCase();
}

/** Every block in a tree, by its normalized ID. */
export function indexBlocks(blocks: Block[], index = new Map<string, Block>()): Map<string, Block> {
  for (const block of blocks) {
    index.set(normalizeId(block.id), block);

    if (block.children) {
      indexBlocks(block.children, index);
    }
  }

  return index;
}

function countOccurrences(text: string, search: string): number {
  if (!search) {
    return 0;
  }

  let count = 0;
  for (let i = text.indexOf(search); i !== -1; i = text.indexOf(search, i + search.length)) {
    count++;
  }

  return count;
}

/** The index of the nth (zero-based) non-overlapping match, or -1. */
function nthIndexOf(text: string, search: string, n: number): number {
  let index = text.indexOf(search);

  for (let i = 0; i < n && index !== -1; i++) {
    index = text.indexOf(search, index + search.length);
  }

  return index;
}
