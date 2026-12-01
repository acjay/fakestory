/**
 * Renders the site's icons from scripts/icon.html into public/. Run it after
 * changing the HTML.
 *
 * - favicon.ico: 32×32, for browser tabs, and for anything that asks for
 *   /favicon.ico without reading the page.
 * - icon-192.png: a larger round mark, for browsers that want one.
 * - apple-touch-icon.png: 180×180, filling the square, for home screens.
 *
 * Uses Playwright, which isn't a dependency of the site. With it installed
 * globally (npm install -g playwright && npx playwright install chromium):
 *
 *   NODE_PATH=$(npm root -g) node scripts/icons.ts
 */

import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Required, not imported: require follows NODE_PATH to a global install,
// and type-checking doesn't need Playwright.
const { chromium } = createRequire(import.meta.url)('playwright');

const html = pathToFileURL(join(import.meta.dirname, 'icon.html')).href;
const publicDir = join(import.meta.dirname, '..', 'public');

const browser = await chromium.launch();

/** The mark as a PNG, `size` pixels square. */
async function render(size: number, { square = false } = {}): Promise<Buffer> {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.goto(square ? `${html}?square` : html);
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ omitBackground: !square });
  await page.close();
  return png;
}

writeFileSync(join(publicDir, 'favicon.ico'), icoFromPng(await render(32), 32));
writeFileSync(join(publicDir, 'icon-192.png'), await render(192));
writeFileSync(join(publicDir, 'apple-touch-icon.png'), await render(180, { square: true }));
await browser.close();

console.log('Wrote public/favicon.ico, icon-192.png and apple-touch-icon.png');

/** An .ico file holding one PNG image, which every current browser reads. */
function icoFromPng(png: Buffer, size: number): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(1, 4); // one image

  const entry = Buffer.alloc(16);
  entry.writeUInt8(size, 0); // width
  entry.writeUInt8(size, 1); // height
  entry.writeUInt8(0, 2); // no palette
  entry.writeUInt8(0, 3); // reserved
  entry.writeUInt16LE(1, 4); // color planes
  entry.writeUInt16LE(32, 6); // bits per pixel
  entry.writeUInt32LE(png.length, 8);
  entry.writeUInt32LE(header.length + entry.length, 12); // where the image starts

  return Buffer.concat([header, entry, png]);
}
