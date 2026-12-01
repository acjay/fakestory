/**
 * Renders the share image, public/share.png, from scripts/share-image.html,
 * at the 1200×630 that link previews use. Run it after changing the HTML.
 *
 * Uses Playwright, which isn't a dependency of the site. With it installed
 * globally (npm install -g playwright && npx playwright install chromium):
 *
 *   NODE_PATH=$(npm root -g) node scripts/share-image.ts
 */

import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Required, not imported: require follows NODE_PATH to a global install,
// and type-checking doesn't need Playwright.
const { chromium } = createRequire(import.meta.url)('playwright');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(pathToFileURL(join(import.meta.dirname, 'share-image.html')).href);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: join(import.meta.dirname, '..', 'public', 'share.png') });
await browser.close();

console.log('Wrote public/share.png');
