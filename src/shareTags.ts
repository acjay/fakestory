/**
 * The tags link previews read (Open Graph, plus X's card), so a link to the
 * site shows its title, a line about it and its image in chat and social
 * apps. The build writes them into each prerendered page (scripts/prerender.ts);
 * the pages it doesn't prerender (/all/, /demos/) carry fixed ones in their HTML.
 */

import type { Block } from './model';
import { textOf } from './storyLinks';
import { withExamples } from './regex';

/** Production's address: previews' links point here, from any build. */
export const SITE_URL = 'https://fakestory.music';

export const SITE_NAME = 'The Fake Story of Music';

/** The site's blurb: the opening page's description, and the fallback for pages without text of their own. */
export const SITE_DESCRIPTION =
  'A highly interactive project exploring why our music system is the way it is, building up from first principles and using more than 50 demos to allow you to hear, see, and play with the concepts.';

/** The share image (public/share.png, made from scripts/share-image.html). */
const IMAGE = { path: '/share.png', width: 1200, height: 630, alt: 'The Fake Story of Music, beside its ♫ mark' };

/** Longest description: a first sentence that runs on is cut at a word near here. */
const MAX_DESCRIPTION = 300;

/** Abbreviations whose period doesn't end a sentence. */
const ABBREVIATIONS = ['e.g', 'i.e', 'etc', 'vs', 'cf', 'ca', 'approx', 'Mr', 'Mrs', 'Ms', 'Dr', 'St'];

export type ShareInfo = {
  /** The page's own title, e.g. "Hertz and cents": previews show the site's name separately. */
  title: string;

  /** The page's address, e.g. "/hertz-and-cents/". */
  path: string;

  description: string;
};

/** The tags for a page, as HTML for its <head>. */
export function shareTags({ title, path, description }: ShareInfo): string {
  const url = SITE_URL + path;
  const tags: [string, string, string][] = [
    ['name', 'description', description],
    ['property', 'og:type', 'website'],
    ['property', 'og:site_name', SITE_NAME],
    ['property', 'og:title', title],
    ['property', 'og:description', description],
    ['property', 'og:url', url],
    ['property', 'og:image', SITE_URL + IMAGE.path],
    ['property', 'og:image:width', String(IMAGE.width)],
    ['property', 'og:image:height', String(IMAGE.height)],
    ['property', 'og:image:alt', IMAGE.alt],
    ['name', 'twitter:card', 'summary_large_image'],
  ];

  return [
    `<link rel="canonical" href="${escapeAttribute(url)}" />`,
    ...tags.map(([key, name, content]) => `<meta ${key}="${name}" content="${escapeAttribute(content)}" />`),
  ].join('\n    ');
}

/**
 * A page's description: the first sentence of its first paragraph. Sections
 * lead with a sentence that sums them up. The site's description if it has
 * no paragraph.
 */
export function pageDescription(blocks: Block[]): string {
  return summaryOf(blocks) ?? SITE_DESCRIPTION;
}

/**
 * What some blocks are about, in a line: the first sentence of their first
 * paragraph, as in link previews. Shown in the contents menu, the contents
 * page and unreleased parts' callouts. None if there's no paragraph.
 */
export function summaryOf(blocks: Block[]): string | undefined {
  const paragraph = blocks.find((block) => block.type === 'paragraph' && textOf(block).trim());
  const text = paragraph ? textOf(paragraph).replace(/\s+/g, ' ').trim() : '';
  return text ? firstSentence(text) : undefined;
}

/** Where a sentence may end: its punctuation, any closing quote or bracket, then a space or the end. */
const SENTENCE_END = withExamples(/[.!?…]+[”’"')\]]*(?=\s|$)/g, {
  matches: {
    'A tone. Then': '.',
    'Did it? Yes': '?',
    'As they say, “the map.” This': '.”',
    'Wait… then': '…',
    'The end.': '.',
  },
  rejects: ['3.5 cents', 'e.g.x', 'no end'],
});

/**
 * The first sentence of some text: up to the first ".", "?", "!" or "…"
 * followed by a space (or the end), with any closing quote or bracket, but
 * not after an abbreviation like "e.g.". One that runs on past
 * MAX_DESCRIPTION is cut at a word.
 */
export function firstSentence(text: string): string {
  for (const match of text.matchAll(SENTENCE_END)) {
    const before =
      text
        .slice(0, match.index)
        .split(/[\s(“"‘]/)
        .pop() ?? '';
    if (match[0].startsWith('.') && ABBREVIATIONS.includes(before)) {
      continue;
    }
    const sentence = text.slice(0, match.index + match[0].length);
    if (sentence.length <= MAX_DESCRIPTION) {
      return sentence;
    }
    break;
  }

  if (text.length <= MAX_DESCRIPTION) {
    return text;
  }
  const cut = text.slice(0, MAX_DESCRIPTION);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:.–—-]+$/, '')}…`;
}

function escapeAttribute(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
