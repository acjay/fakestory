/**
 * The hosts whose /demos/ addresses are ours: production at fakestory.music
 * and at its workers.dev address (where the story's earlier embeds point),
 * and any branch's preview build, e.g. adding-sharps-fakestory.alanjay1.workers.dev.
 * The site draws a demo at any of them with its own code, so a demo can be
 * tried in Notion from a preview build and still work on the site once its
 * code is on main (see scripts/demoUrls.ts). No imports but regex.ts, so the
 * import scripts can use it under Node.
 */
import { withExamples } from '../regex.ts';

export const SITE_HOST = 'fakestory.music';

// Our builds on workers.dev: production (no branch), or a branch's preview build.
export const BUILD_HOST = withExamples(/^(?:(?<branch>[a-z0-9-]+)-)?fakestory\.alanjay1\.workers\.dev$/, {
  matches: {
    'fakestory.alanjay1.workers.dev': { branch: undefined },
    'adding-sharps-fakestory.alanjay1.workers.dev': { branch: 'adding-sharps' },
    'content-notion-fakestory.alanjay1.workers.dev': { branch: 'content-notion' },
  },
  rejects: ['fakestory.music', 'fakestory.alanjay1.workers.dev.evil.com', 'other.alanjay1.workers.dev'],
});

export function isDemoHost(host: string): boolean {
  return host === SITE_HOST || BUILD_HOST.test(host);
}

/** The branch a preview build's host names, as its address has it (e.g. "adding-sharps"), or null for another host. */
export function previewBranch(host: string): string | null {
  const branch = host.match(BUILD_HOST)?.groups?.branch;
  return branch && branch !== 'main' ? branch : null;
}
