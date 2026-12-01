/**
 * Which builds leave out parts that are coming soon (see src/comingSoon.ts),
 * and the Vite plugin that does it, as the story is bundled.
 *
 * Production leaves them out; previews and local development show them, so
 * they can be polished in place. Cloudflare's builds say which branch they
 * build in WORKERS_CI_BRANCH: anything but `main` is a preview. Any other
 * build (`npm run build` here, or if that variable were ever missing) leaves
 * them out too, so unreleased content never ships by accident.
 * SHOW_UNRELEASED=1 shows them anyway, e.g. to build a preview locally.
 */

import type { Plugin } from 'vite';

import { withComingSoon } from '../src/comingSoon.ts';
import type { Story } from '../src/model.ts';

export function hidesUnreleased(command: 'build' | 'serve'): boolean {
  if (process.env.SHOW_UNRELEASED === '1' || command === 'serve') {
    return false;
  }
  const branch = process.env.WORKERS_CI_BRANCH;
  return !branch || branch === 'main';
}

/** Applies coming-soon parts to the story as it's bundled. */
export function unreleasedContent(): Plugin {
  let hide = true;
  return {
    name: 'unreleased-content',
    enforce: 'pre',
    configResolved(config) {
      hide = hidesUnreleased(config.command);
    },
    transform(code, id) {
      if (!id.replace(/\?.*$/, '').endsWith('/content/story.json')) {
        return null;
      }
      return { code: JSON.stringify(withComingSoon(JSON.parse(code) as Story, { hide })), map: null };
    },
  };
}
