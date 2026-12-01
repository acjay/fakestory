/**
 * Keeps search engines out of preview builds. Production (`main`) serves
 * public/robots.txt, which lets everyone in; every other branch's build gets
 * this robots.txt instead. Cloudflare's builds name their branch in
 * WORKERS_CI_BRANCH; local builds are treated as production.
 *
 * Only robots.txt, not an `X-Robots-Tag: noindex` header: Telegram makes no
 * link preview for pages with that header, and previews' links should
 * preview too.
 */

import type { Plugin } from 'vite';

export const PREVIEW_ROBOTS = `# A preview build: search engines stay out, so only the production site
# (https://fakestory.music) is found in searches.

# Link-preview fetchers for chat and social apps may read the pages, so links
# to the preview show its title and image. They only fetch a page someone shared.
User-agent: TelegramBot
User-agent: Twitterbot
User-agent: facebookexternalhit
User-agent: Facebot
User-agent: WhatsApp
User-agent: Slackbot-LinkExpanding
User-agent: Discordbot
User-agent: LinkedInBot
Allow: /

User-agent: *
Disallow: /
`;

/** Whether this build is a preview: a Cloudflare build of any branch but `main`. */
export function isPreviewBuild(branch = process.env.WORKERS_CI_BRANCH): boolean {
  return Boolean(branch) && branch !== 'main';
}

/** On a preview build, replace robots.txt with one that keeps search engines out. */
export function previewRobots(): Plugin {
  return {
    name: 'preview-robots',
    apply: 'build',

    generateBundle() {
      if (isPreviewBuild()) {
        // Emitted files take the place of the copy from public/.
        this.emitFile({ type: 'asset', fileName: 'robots.txt', source: PREVIEW_ROBOTS });
      }
    },
  };
}
