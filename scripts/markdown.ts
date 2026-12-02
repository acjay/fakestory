/**
 * A Markdown rendering of the story, committed as content/story.md next to
 * the snapshot, so a content pull request's diff reads like edits to a
 * document. GitHub can also show a .md file's diff rendered ("rich diff").
 *
 * The site never reads it: content/story.json is what's published. The
 * import writes both from the same snapshot, so they always match.
 *
 * Mostly plain Markdown, plus:
 * - footnotes as GitHub footnotes, labelled by the end of their Notion
 *   discussion ID ([^25a664f4]) rather than numbered, so adding one doesn't
 *   renumber the rest. Each definition follows the block that first cites
 *   it, keeping a new footnote's diff in one place. GitHub still numbers
 *   them 1, 2, 3… and lists them at the end when rendering;
 * - math as $…$ and $$…$$, which GitHub displays;
 * - dynamic numbers as <dynamic-content expr="…">200Hz</dynamic-content>, so a
 *   change to an expression shows in the diff even when the number doesn't.
 *   GitHub drops the unknown tag when rendering and shows only the number;
 * - the glossary, if there is one, as a last section, its terms in order.
 */

import type { Block, RichText, Story } from '../src/model.ts';
import { subpageTitle } from '../src/subpageBlocks.ts';
import { withExamples } from '../src/regex.ts';

/** A demo's page on the site, by its slug. */
const DEMO_PATH = withExamples(/^\/demos\/(?<slug>[^/]+)\/?$/, {
  matches: { '/demos/harmonic-tone/': { slug: 'harmonic-tone' }, '/demos/clang': { slug: 'clang' } },
  rejects: ['/demos/', '/intro/', '/demos/clang/more/'],
});

/** Text with the spaces at either end apart, so formatting markers can touch the text. */
const EDGE_SPACES = withExamples(/^(?<leading>\s*)(?<core>[\s\S]*?)(?<trailing>\s*)$/, {
  matches: {
    ' bold ': { leading: ' ', core: 'bold', trailing: ' ' },
    'two\nlines ': { leading: '', core: 'two\nlines', trailing: ' ' },
    '   ': { leading: '   ', core: '', trailing: '' },
  },
});

const HEADER =
  '<!-- Generated from Notion by `npm run import:notion`, from content/story.json. ' +
  "Edits here are overwritten, and the site doesn't read this file. -->";

export function renderStoryMarkdown(story: Story): string {
  const footnotes = new Footnotes(story);

  const body = renderBlocks(story.blocks, footnotes, { topLevel: true });
  const glossary = renderGlossary(story, footnotes);

  return `${[HEADER, `# ${escapeText(story.title)}`, ...body, ...glossary].join('\n\n')}\n`;
}

/** The glossary's terms, alphabetically, each with its definition. */
function renderGlossary(story: Story, footnotes: Footnotes): string[] {
  const entries = Object.values(story.glossary).sort((a, b) => a.name.localeCompare(b.name));
  if (entries.length === 0) {
    return [];
  }

  const terms = entries.map(
    (entry) =>
      `**${escapeText(entry.name)}**${entry.verbatim ? ' (sic)' : ''}` +
      `${entry.synonyms ? ` (also: ${entry.synonyms.map(escapeText).join(', ')})` : ''}: ` +
      renderRichText(entry.definition, footnotes).join('<br>'),
  );
  return ['## Glossary', ...terms, ...footnotes.takeDefinitions()];
}

/**
 * Footnote labels, and the definitions still to be written: each is written
 * once, after the top-level block that first cites it.
 */
class Footnotes {
  private story: Story;
  private labels: Map<string, string>;
  private written = new Set<string>();
  private pending: string[] = [];

  constructor(story: Story) {
    this.story = story;
    this.labels = stableLabels(Object.keys(story.footnotes));
  }

  /** The label for a citation, e.g. "25a664f4"; queues its definition the first time. */
  cite(id: string): string {
    if (!this.written.has(id)) {
      this.written.add(id);
      this.pending.push(id);
    }
    return this.labelFor(id);
  }

  /** Definitions cited since the last call, as one chunk (or none). */
  takeDefinitions(): string[] {
    const lines: string[] = [];

    // A footnote's own text can cite another footnote, which then queues too.
    while (this.pending.length > 0) {
      const id = this.pending.shift()!;
      const text = renderRichText(this.story.footnotes[id] ?? [], this).join('<br>');
      lines.push(`[^${this.labelFor(id)}]: ${text}`);
    }

    return lines.length > 0 ? [lines.join('\n')] : [];
  }

  private labelFor(id: string): string {
    return this.labels.get(id) ?? stableLabels([id]).get(id)!;
  }
}

/**
 * Short labels from the end of each ID (the start of Notion's IDs is shared
 * by everything created around the same time). Eight characters, or more
 * where two IDs would otherwise get the same label.
 */
function stableLabels(ids: string[]): Map<string, string> {
  const clean = (id: string) => id.replace(/[^0-9a-zA-Z]/g, '').toLowerCase();

  for (let length = 8; ; length++) {
    const labels = new Map(ids.map((id) => [id, clean(id).slice(-length)]));
    const unique = new Set(labels.values()).size === ids.length;
    const longest = Math.max(0, ...ids.map((id) => clean(id).length));

    if (unique || length >= longest) {
      return labels;
    }
  }
}

// --- Blocks -------------------------------------------------------------

/**
 * Render a list of sibling blocks as Markdown chunks, to be joined by blank
 * lines. Consecutive list items of one kind share a chunk, so the list stays
 * tight.
 */
function renderBlocks(blocks: Block[], footnotes: Footnotes, { topLevel = false } = {}): string[] {
  const chunks: string[] = [];
  let listNumber = 0;
  let previousType: string | undefined;

  for (const block of blocks) {
    listNumber = block.type === 'numbered_list_item' && previousType === block.type ? listNumber + 1 : 1;
    const continuesList = isListItem(block) && previousType === block.type && chunks.length > 0;

    // Footnote definitions go between top-level blocks (not inside a list,
    // quote or table), after the block that cited them.
    if (topLevel && !continuesList) {
      chunks.push(...footnotes.takeDefinitions());
    }

    const rendered = renderBlock(block, footnotes, listNumber);

    if (continuesList) {
      chunks[chunks.length - 1] += `\n${rendered}`;
    } else if (rendered !== '') {
      chunks.push(rendered);
    }

    previousType = block.type;
  }

  if (topLevel) {
    chunks.push(...footnotes.takeDefinitions());
  }

  return chunks;
}

function renderBlock(block: Block, footnotes: Footnotes, listNumber: number): string {
  const data = (block[block.type] ?? {}) as Record<string, unknown>;
  const text = renderRichText((data.rich_text as RichText[] | undefined) ?? [], footnotes).join('<br>');
  const children = renderBlocks(block.children ?? [], footnotes).join('\n\n');

  // Text, then any nested blocks after it.
  const withChildren = (own: string) => [own, children].filter((part) => part !== '').join('\n\n');

  switch (block.type) {
    // The story's title is the only "#" heading, so Notion's headings start at "##".
    case 'heading_1':
      // A part marked "Unreleased:" in Notion: its sections are hidden on the site.
      return withChildren(block.unreleased ? `## ${text}\n\n> 🚧 Coming soon` : `## ${text}`);
    case 'heading_2':
      return withChildren(block.unreleased ? `### ${text}\n\n> 🚧 Coming soon` : `### ${text}`);
    case 'heading_3':
      return withChildren(`#### ${text}`);

    case 'paragraph':
      return withChildren(escapeLineStart(text));

    case 'bulleted_list_item':
    case 'numbered_list_item': {
      const marker = block.type === 'bulleted_list_item' ? '- ' : `${listNumber}. `;
      return marker + indent(withChildren(escapeLineStart(text)), ' '.repeat(marker.length)).trimStart();
    }

    case 'quote':
      return quote(withChildren(escapeLineStart(text)));

    case 'callout': {
      const icon = data.icon as { type?: string; emoji?: string } | undefined;
      const emoji = icon?.type === 'emoji' && icon.emoji ? `${icon.emoji} ` : '';
      return quote(withChildren(emoji + escapeLineStart(text)));
    }

    case 'table':
      return renderTable(block, data, footnotes);

    case 'image': {
      const caption = renderRichText((data.caption as RichText[] | undefined) ?? [], footnotes).join(' ');
      const altText = plainText((data.caption as RichText[] | undefined) ?? []).replace(/[[\]\\]/g, '\\$&');
      const path = data.type === 'local' && typeof data.path === 'string' ? data.path : undefined;

      const image = path ? `![${altText}](${path})` : '*(Image not available)*';
      return caption ? `${image}\n\n*${caption}*` : image;
    }

    // Shared content renders as if written here; columns one after another.
    case 'synced_block':
      return children || '*(Synced block with no content)*';
    case 'column_list':
    case 'column':
      return children;

    case 'equation':
      return `$$\n${String(data.expression ?? '').trim()}\n$$`;

    case 'divider':
      return '---';

    case 'embed':
      return renderEmbed(data);

    // A page embedded in the story's page: on the site, a page of its own (see src/subpages.ts).
    case 'child_page':
      return withChildren(`## 📄 ${escapeText(subpageTitle(block))}`);

    default:
      return withChildren(`*(Unsupported block: ${block.type})*`);
  }
}

function isListItem(block: Block): boolean {
  return block.type === 'bulleted_list_item' || block.type === 'numbered_list_item';
}

/**
 * A GitHub table. Markdown tables always have a header row, so a table
 * without one in Notion gets an empty header.
 */
function renderTable(block: Block, data: Record<string, unknown>, footnotes: Footnotes): string {
  const rows = (block.children ?? []).map((row) => {
    const cells = ((row.table_row as { cells?: RichText[][] } | undefined)?.cells ?? []).map((cell) =>
      renderRichText(cell, footnotes).join('<br>'),
    );
    return `| ${cells.join(' | ')} |`;
  });

  const width = Number(data.table_width) || 1;
  const separator = `|${' --- |'.repeat(width)}`;

  if (data.has_column_header && rows.length > 0) {
    return [rows[0], separator, ...rows.slice(1)].join('\n');
  }
  return [`|${'   |'.repeat(width)}`, separator, ...rows].join('\n');
}

/**
 * An embed, as a link. For one of our demos, the link is named after the
 * demo, and its settings are spelled out, so a change to them reads clearly
 * in a diff.
 */
function renderEmbed(data: Record<string, unknown>): string {
  const url = typeof data.url === 'string' ? data.url : undefined;
  if (!url) {
    return '*(Embedded file)*';
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return `Embed: <${url}>`;
  }

  const demo = parsed.pathname.match(DEMO_PATH)?.groups?.slug;
  if (!demo) {
    return `Embed: <${url}>`;
  }

  const params = [...parsed.searchParams].filter(([name]) => name !== 'title');
  const title = parsed.searchParams.get('title') ?? demo;
  const settings = params.map(([name, value]) => `\`${name}=${value}\``).join(', ');

  return `**Demo:** [${escapeText(title)}](${url}) (${demo}${settings ? `: ${settings}` : ''})`;
}

// --- Rich text ----------------------------------------------------------

/**
 * Render rich text as inline Markdown. Returns one string per line, since
 * callers join lines differently (a table cell can't hold a line break).
 */
function renderRichText(runs: RichText[], footnotes: Footnotes): string[] {
  let markdown = '';

  // Runs sharing a footnote get one marker after the last of them; runs
  // sharing a dynamic expression get one tag around all of them.
  for (const noteGroup of groupBy(runs, (run) => run.footnote)) {
    for (const dynamicGroup of groupBy(noteGroup, (run) => run.dynamic)) {
      const inner = groupBy(dynamicGroup, formatKey).map(renderSameFormat).join('');
      const expression = dynamicGroup[0].dynamic;

      markdown += expression
        ? `<dynamic-content expr="${escapeAttribute(expression)}">${inner}</dynamic-content>`
        : inner;
    }

    const footnote = noteGroup[0].footnote;
    if (footnote) {
      markdown += `[^${footnotes.cite(footnote)}]`;
    }
  }

  return markdown.split('\n');
}

/** Consecutive items with the same key, in order. */
function groupBy<T>(items: T[], key: (item: T) => unknown): T[][] {
  const groups: T[][] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && key(last[0]) === key(item)) {
      last.push(item);
    } else {
      groups.push([item]);
    }
  }
  return groups;
}

/** Runs with the same key render as one span, so "**a****b**" doesn't happen. */
function formatKey(run: RichText): unknown {
  // Equations and mentions stand alone: the run itself is a key nothing else matches.
  if (run.type !== 'text') {
    return run;
  }
  const { bold, italic, strikethrough, code } = run.annotations ?? {};
  return JSON.stringify([bold, italic, strikethrough, code, run.href ?? null]);
}

/** Runs with the same formatting and link, as one span. */
function renderSameFormat(runs: RichText[]): string {
  const first = runs[0];

  if (first.type === 'equation') {
    return `$${(first.equation?.expression ?? first.plain_text).trim()}$`;
  }

  const raw = runs.map((run) => run.plain_text).join('');
  const { bold, italic, strikethrough, code } = first.annotations ?? {};

  // Markers must touch the text: "** bold**" isn't bold. So surrounding
  // spaces go outside them.
  const { leading, core, trailing } = raw.match(EDGE_SPACES)?.groups ?? {
    leading: '',
    core: raw,
    trailing: '',
  };
  if (core === '') {
    return raw;
  }

  let span = code ? codeSpan(core) : escapeText(core);
  if (strikethrough) span = `~~${span}~~`;
  if (italic) span = `*${span}*`;
  if (bold) span = `**${span}**`;

  if (first.href) {
    span = `[${span}](${first.href.replace(/[()\s]/g, encodeURIComponent)})`;
  }

  return leading + span + trailing;
}

function codeSpan(text: string): string {
  const longestRun = Math.max(0, ...(text.match(/`+/g) ?? []).map((ticks) => ticks.length));
  const fence = '`'.repeat(longestRun + 1);
  const padding = text.startsWith('`') || text.endsWith('`') ? ' ' : '';
  return `${fence}${padding}${text}${padding}${fence}`;
}

function plainText(runs: RichText[]): string {
  return runs.map((run) => run.plain_text).join('');
}

// --- Escaping -----------------------------------------------------------

/** Escape characters that Markdown (or GitHub's math and HTML) would interpret. */
function escapeText(text: string): string {
  return text.replace(/[\\`*_[\]<>|$~]/g, '\\$&').replace(/&(?=#?\w+;)/g, '&amp;');
}

/** A line start that Markdown would read as a heading, a list item or an underline. */
const LINE_START_MARKER = withExamples(/^(?<indent>\s*)(?<marker>[#+-]|=+$)/, {
  matches: {
    '# not a heading': { indent: '', marker: '#' },
    '  - not a list': { indent: '  ', marker: '-' },
    '===': { indent: '', marker: '===' },
  },
  rejects: ['A sentence # here', '== and more', 'α1'],
});

/** A line start that Markdown would read as a numbered list item: "1. " or "1) ". */
const NUMBERED_LINE_START = withExamples(/^(?<number>\s*\d+)(?<marker>[.)])(?<space>\s)/, {
  matches: {
    '1. Not a list': { number: '1', marker: '.', space: ' ' },
    ' 12) Nor this': { number: ' 12', marker: ')', space: ' ' },
  },
  rejects: ['1.5 cents', 'Part 1. Tones', '1.'],
});

/**
 * Escape a line start that would turn a paragraph into something else: a
 * heading, list item or quote.
 */
function escapeLineStart(text: string): string {
  return text
    .split('<br>')
    .map((line) =>
      line
        .replace(LINE_START_MARKER, '$<indent>\\$<marker>')
        .replace(NUMBERED_LINE_START, '$<number>\\$<marker>$<space>'),
    )
    .join('<br>');
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function indent(text: string, prefix: string): string {
  return text
    .split('\n')
    .map((line) => (line === '' ? '' : prefix + line))
    .join('\n');
}

function quote(text: string): string {
  return text
    .split('\n')
    .map((line) => (line === '' ? '>' : `> ${line}`))
    .join('\n');
}
