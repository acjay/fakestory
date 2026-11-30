/**
 * A Markdown rendering of the story, committed as content/story.md next to
 * the snapshot, so a content pull request's diff reads like edits to a
 * document. GitHub can also show a .md file's diff rendered ("rich diff").
 *
 * The site never reads it: content/story.json is what's published. The
 * import writes both from the same snapshot, so they always match.
 *
 * Mostly plain Markdown, plus:
 * - footnotes as GitHub footnotes ([^1]), numbered in reading order;
 * - math as $…$ and $$…$$, which GitHub displays;
 * - dynamic numbers as <dynamic-content expr="…">200Hz</dynamic-content>, so a
 *   change to an expression shows in the diff even when the number doesn't.
 *   GitHub drops the unknown tag when rendering and shows only the number.
 */

import type { Block, RichText, Story } from '../src/model.ts';

const HEADER =
  '<!-- Generated from Notion by `npm run import:notion`, from content/story.json. ' +
  "Edits here are overwritten, and the site doesn't read this file. -->";

export function renderStoryMarkdown(story: Story): string {
  const footnotes = new FootnoteNumbers();

  const body = renderBlocks(story.blocks, footnotes);

  // Footnote definitions go at the end, in the order they're referenced.
  const definitions = footnotes.order.map(
    (id, index) => `[^${index + 1}]: ${renderRichText(story.footnotes[id] ?? [], footnotes).join('<br>')}`,
  );

  const sections = [HEADER, `# ${escapeText(story.title)}`, ...body];
  if (definitions.length > 0) {
    sections.push(definitions.join('\n'));
  }

  return `${sections.join('\n\n')}\n`;
}

/** Footnote IDs numbered in order of first reference. */
class FootnoteNumbers {
  order: string[] = [];

  numberFor(id: string): number {
    let index = this.order.indexOf(id);
    if (index === -1) {
      index = this.order.push(id) - 1;
    }
    return index + 1;
  }
}

// --- Blocks -------------------------------------------------------------

/**
 * Render a list of sibling blocks as Markdown chunks, to be joined by blank
 * lines. Consecutive list items of one kind share a chunk, so the list stays
 * tight.
 */
function renderBlocks(blocks: Block[], footnotes: FootnoteNumbers): string[] {
  const chunks: string[] = [];
  let listNumber = 0;
  let previousType: string | undefined;

  for (const block of blocks) {
    listNumber = block.type === 'numbered_list_item' && previousType === block.type ? listNumber + 1 : 1;

    const rendered = renderBlock(block, footnotes, listNumber);
    const continuesList = isListItem(block) && previousType === block.type && chunks.length > 0;

    if (continuesList) {
      chunks[chunks.length - 1] += `\n${rendered}`;
    } else if (rendered !== '') {
      chunks.push(rendered);
    }

    previousType = block.type;
  }

  return chunks;
}

function renderBlock(block: Block, footnotes: FootnoteNumbers, listNumber: number): string {
  const data = (block[block.type] ?? {}) as Record<string, unknown>;
  const text = renderRichText((data.rich_text as RichText[] | undefined) ?? [], footnotes).join('<br>');
  const children = renderBlocks(block.children ?? [], footnotes).join('\n\n');

  // Text, then any nested blocks after it.
  const withChildren = (own: string) => [own, children].filter((part) => part !== '').join('\n\n');

  switch (block.type) {
    // The story's title is the only "#" heading, so Notion's headings start at "##".
    case 'heading_1':
      return withChildren(`## ${text}`);
    case 'heading_2':
      return withChildren(`### ${text}`);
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
function renderTable(block: Block, data: Record<string, unknown>, footnotes: FootnoteNumbers): string {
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

  const demo = parsed.pathname.match(/^\/demos\/([^/]+)\/?$/)?.[1];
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
function renderRichText(runs: RichText[], footnotes: FootnoteNumbers): string[] {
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
      markdown += `[^${footnotes.numberFor(footnote)}]`;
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
  const [, leading, core, trailing] = raw.match(/^(\s*)([\s\S]*?)(\s*)$/) ?? ['', '', raw, ''];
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

/**
 * Escape a line start that would turn a paragraph into something else: a
 * heading, list item or quote.
 */
function escapeLineStart(text: string): string {
  return text
    .split('<br>')
    .map((line) => line.replace(/^(\s*)([#+-]|=+$)/, '$1\\$2').replace(/^(\s*\d+)([.)])(\s)/, '$1\\$2$3'))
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
