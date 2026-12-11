import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { configDefaults } from 'vitest/config';

import { themeChoice } from './scripts/postcss-theme-choice';
import { previewLink } from './scripts/previewLink';
import { previewRobots } from './scripts/robots';
import { siteIcons } from './scripts/siteIcons';

export default defineConfig(async () => ({
  // Every page links to the site's icons; preview builds keep search engines out (see scripts/robots.ts).
  plugins: [react(), siteIcons(), previewRobots()],

  // On a preview build, its pull request, for the links menu (see scripts/previewLink.ts).
  define: { __PREVIEW_LINK__: JSON.stringify(await previewLink()) },

  // Dark mode follows the reader's choice in the controls menu, as well as the system's.
  css: { postcss: { plugins: [themeChoice()] } },

  // Not the shared skills' templates in .claude/, which are tests for a new project, not this one.
  test: { exclude: [...configDefaults.exclude, '.claude/**'] },

  build: {
    rollupOptions: {
      // The reading page (the story a section at a time), the whole story on one page, the demo index, and one standalone page per demo (demos/<slug>/index.html).
      // The dev-only harness pages are deliberately not listed.
      input: {
        main: resolve('index.html'),
        all: resolve('all/index.html'),
        demos: resolve('demos/index.html'),
        ...demoPages(),
      },
    },
  },
}));

/** Every demos/<slug>/index.html, keyed for the build as demos/<slug>. */
function demoPages(): Record<string, string> {
  const slugs = readdirSync('demos', { withFileTypes: true }).filter((entry) => entry.isDirectory());
  return Object.fromEntries(slugs.map((entry) => [`demos/${entry.name}`, resolve('demos', entry.name, 'index.html')]));
}
