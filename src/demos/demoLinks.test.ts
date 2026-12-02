import { describe, expect, it } from 'vitest';

import { formatDay, linksByDay, newestLinks } from './demoLinks';
import { DEMOS, type DemoEntry } from './registry';

describe('the demo index, newest first', () => {
  it('knows when every demo and variant went live', () => {
    for (const [slug, demo] of Object.entries(DEMOS)) {
      expect(demo.released, slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const variant of demo.variants) {
        expect(variant.released, `${slug}: ${variant.name}`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });

  it('lists every demo page and variant once, newest first', () => {
    const links = newestLinks();
    const count = Object.values(DEMOS).reduce((total, demo) => total + 1 + demo.variants.length, 0);

    expect(links).toHaveLength(count);
    expect(new Set(links.map((link) => link.path)).size).toBe(count);
    expect(links.every((link, index) => index === 0 || link.released <= links[index - 1].released)).toBe(true);
  });

  it('puts variants’ titles in their URLs, and groups links by day', () => {
    const demo = (released: string, variants: DemoEntry['variants']) =>
      ({ title: 'Demo', released, description: '', parameters: [], variants, Component: () => null }) as DemoEntry;
    const links = newestLinks({
      old: demo('2026-11-20', [{ name: 'Newer', released: '2026-11-25', query: 'size=5', title: 'Five notes' }]),
      new: demo('2026-11-25', []),
    });

    expect(links.map((link) => link.path)).toEqual([
      '/demos/old/?size=5&title=Five notes',
      '/demos/new/',
      '/demos/old/',
    ]);
    expect(linksByDay(links).map(({ day, links: onDay }) => [day, onDay.length])).toEqual([
      ['2026-11-25', 2],
      ['2026-11-20', 1],
    ]);
  });

  it('writes days out', () => {
    expect(formatDay('2026-12-02')).toBe('December 2, 2026');
  });
});
