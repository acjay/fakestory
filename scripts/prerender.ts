/**
 * Writes each page of the story a section at a time to its own HTML file in
 * dist/, after `vite build`: dist/index.html for the opening, and
 * dist/<section>/index.html for the rest. Each file holds its page already
 * drawn, so it shows before the site's script loads; the script then takes
 * over (see src/prerender.tsx and src/sectionsMain.tsx).
 *
 * Usage: node scripts/prerender.ts (part of `npm run build`).
 */

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import react from '@vitejs/plugin-react';
import { build } from 'vite';

import { unreleasedContent } from './unreleased.ts';

import type { RenderedPage } from '../src/prerender.tsx';

const dist = resolve('dist');
const serverBuild = resolve('node_modules/.prerender');

// Build the page renderer for Node. Its image addresses match the site's, as both
// fingerprint the same files.
await build({
  configFile: false,
  logLevel: 'warn',
  plugins: [react(), unreleasedContent()],
  build: { ssr: 'src/prerender.tsx', outDir: serverBuild, emptyOutDir: true },
});

const { renderPages } = (await import(pathToFileURL(join(serverBuild, 'prerender.js')).href)) as {
  renderPages: () => RenderedPage[];
};

// The opening page's file, as Vite built it: its scripts and styles, and an empty root.
const template = readFileSync(join(dist, 'index.html'), 'utf8');
const emptyRoot = '<div id="root"></div>';
if (!template.includes(emptyRoot)) {
  throw new Error(`dist/index.html has no ${emptyRoot} to draw the page into`);
}

for (const page of renderPages()) {
  const file = join(dist, page.path, 'index.html');

  // A section named like one of the site's own folders (e.g. "demos") would replace it.
  if (page.path !== '/' && existsSync(file)) {
    throw new Error(`The page ${page.path} would overwrite one of the site's own files`);
  }

  const html = template
    .replace(/<title>.*?<\/title>/, `<title>${escapeHtml(page.title)}</title>\n    ${page.head}`)
    .replace(emptyRoot, `<div id="root">${page.html}</div>`);

  mkdirSync(join(dist, page.path), { recursive: true });
  writeFileSync(file, html);
}

rmSync(serverBuild, { recursive: true, force: true });
console.log('Prerendered the story’s pages');

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
