import { describe, expect, it } from 'vitest';

import { isPreviewBuild, PREVIEW_ROBOTS } from '../scripts/robots.ts';

describe('robots.txt for preview builds', () => {
  it('applies to Cloudflare builds of every branch but main', () => {
    expect(isPreviewBuild('annotations')).toBe(true);
    expect(isPreviewBuild('main')).toBe(false);
    expect(isPreviewBuild(undefined)).toBe(false); // a local build
  });

  it('keeps search engines out, but not link-preview fetchers', () => {
    expect(PREVIEW_ROBOTS).toMatch(/User-agent: \*\nDisallow: \/\n$/);
    expect(PREVIEW_ROBOTS).toContain('User-agent: TelegramBot');
  });
});
