/**
 * Links every page to the site's icons (public/favicon.ico and friends,
 * rendered by scripts/icons.ts), so no page's HTML has to list them.
 */

import type { HtmlTagDescriptor, Plugin } from 'vite';

export const ICON_TAGS: HtmlTagDescriptor[] = [
  { tag: 'link', attrs: { rel: 'icon', href: '/favicon.ico', sizes: '32x32' } },
  { tag: 'link', attrs: { rel: 'icon', href: '/icon-192.png', type: 'image/png', sizes: '192x192' } },
  { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } },
];

export function siteIcons(): Plugin {
  return {
    name: 'site-icons',
    transformIndexHtml: () => ICON_TAGS.map((tag) => ({ ...tag, injectTo: 'head' as const })),
  };
}
