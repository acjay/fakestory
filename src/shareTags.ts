/**
 * The tags link previews read (Open Graph, plus X's card), so a link to the
 * site shows its title, a line about it and its image in chat and social
 * apps. The build writes them into each prerendered page (scripts/prerender.ts);
 * the pages it doesn't prerender (/all/, /demos/) carry fixed ones in their HTML.
 */

import type { Block } from './model';
import { textOf } from './storyLinks';

/** Production's address: previews' links point here, from any build. */
export const SITE_URL = 'https://fakestory.music';

export const SITE_NAME = 'The Fake Story of Music';

/** For pages without text of their own: the story's opening words. */
export const SITE_DESCRIPTION = 'A project exploring why our music system is the way it is.';

/** The share image (public/share.png, made from scripts/share-image.html). */
const IMAGE = { path: '/share.png', width: 1200, height: 630, alt: 'The Fake Story of Music, beside its ♫ mark' };

/** Longest description to show; previews cut them short anyway. */
const MAX_DESCRIPTION = 200;

export type ShareInfo = {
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
 * A page's description: the start of its first paragraph, cut at a word near
 * MAX_DESCRIPTION characters. The site's description if it has none.
 */
export function pageDescription(blocks: Block[]): string {
  const paragraph = blocks.find((block) => block.type === 'paragraph' && textOf(block).trim());
  const text = paragraph ? textOf(paragraph).replace(/\s+/g, ' ').trim() : '';
  if (!text) {
    return SITE_DESCRIPTION;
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
