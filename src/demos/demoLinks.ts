/**
 * Every demo URL the demo index lists, in one list: each demo's own page,
 * and each of its ready-made variants, with when it went live. For the
 * index's newest-first view (/demos/?view=newest), to find the latest URLs
 * to embed.
 */

import { DEMOS, TITLE_PARAMETER, type DemoEntry } from './registry';

export type DemoLink = {
  /** The demo it's a page of, e.g. "scale-generator", and that demo's name. */
  slug: string;
  demoTitle: string;

  /** The variant's name, or none for the demo's own page. */
  variantName?: string;

  /** When it went live (or its URL last changed), YYYY-MM-DD. */
  released: string;

  /** Its path, as written (unencoded, e.g. with spaces in captions). */
  path: string;
};

/** A demo's links: its own page, then its variants, in the registry's order. */
export function linksOf(slug: string, demo: DemoEntry): DemoLink[] {
  return [
    { slug, demoTitle: demo.title, released: demo.released, path: `/demos/${slug}/` },
    ...demo.variants.map((variant) => ({
      slug,
      demoTitle: demo.title,
      variantName: variant.name,
      released: variant.released,
      path: `/demos/${slug}/?${variant.title ? `${variant.query}&${TITLE_PARAMETER}=${variant.title}` : variant.query}`,
    })),
  ];
}

/** Every link, newest first; those released the same day in the registry's order. */
export function newestLinks(demos: Record<string, DemoEntry> = DEMOS): DemoLink[] {
  const links = Object.entries(demos).flatMap(([slug, demo]) => linksOf(slug, demo));
  return links
    .map((link, order) => ({ link, order }))
    .sort((a, b) => b.link.released.localeCompare(a.link.released) || a.order - b.order)
    .map(({ link }) => link);
}

/** Links grouped by the day they were released, newest day first. */
export function linksByDay(links: DemoLink[] = newestLinks()): { day: string; links: DemoLink[] }[] {
  const days: { day: string; links: DemoLink[] }[] = [];
  for (const link of links) {
    const last = days.at(-1);
    if (last?.day === link.released) {
      last.links.push(link);
    } else {
      days.push({ day: link.released, links: [link] });
    }
  }
  return days;
}

/** "2026-12-02" → "December 2, 2026". */
export function formatDay(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
