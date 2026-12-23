import { describe, expect, it } from 'vitest';

import { START_PAGE, type SectionPage } from './sectionPages';
import { StoryOutline } from './storyOutline';

/** A story page with no blocks: a part's own page when `partTitle` is null, otherwise a section. */
const page = (id: string, partTitle: string | null): SectionPage => ({ id, title: id, partTitle, blocks: [] });

// The opening page, then three parts: One with two sections, Two with none, and Three with one.
const outline = new StoryOutline([
  page(START_PAGE, null),
  page('One', null),
  page('One-0', 'One'),
  page('One-1', 'One'),
  page('Two', null),
  page('Three', null),
  page('Three-0', 'Three'),
]);

describe('the story outline', () => {
  it('groups the pages into parts, leaving out the opening page', () => {
    expect(outline.parts.map((part) => [part.title, part.pages.map((each) => each.id)])).toEqual([
      ['One', ['One', 'One-0', 'One-1']],
      ['Two', ['Two']],
      ['Three', ['Three', 'Three-0']],
    ]);
  });

  it('finds a page’s position in the parts, and the page at a position', () => {
    expect(outline.positionOf('One-1')).toEqual({ part: 0, page: 2 });
    expect(outline.positionOf('Two')).toEqual({ part: 1, page: 0 });
    expect(outline.positionOf(START_PAGE)).toBeNull();
    expect(outline.positionOf('missing')).toBeNull();
    expect(outline.pageAt({ part: 2, page: 1 }).id).toBe('Three-0');
  });

  it('goes through a part’s pages in order, its own page first', () => {
    expect(outline.adjacentPage('One', 1)?.id).toBe('One-0');
    expect(outline.adjacentPage('One-1', -1)?.id).toBe('One-0');
  });

  it('crosses into the next part at its own page, and back to the last page of the one before', () => {
    expect(outline.adjacentPage('One-1', 1)?.id).toBe('Two');
    expect(outline.adjacentPage('Two', 1)?.id).toBe('Three');
    expect(outline.adjacentPage('Three', -1)?.id).toBe('Two');
    expect(outline.adjacentPage('Two', -1)?.id).toBe('One-1');
  });

  it('puts the opening page before the first part, and stops at either end of the story', () => {
    expect(outline.adjacentPage('One', -1)?.id).toBe(START_PAGE);
    expect(outline.adjacentPage(START_PAGE, 1)?.id).toBe('One');
    expect(outline.adjacentPage(START_PAGE, -1)).toBeUndefined();
    expect(outline.adjacentPage('Three-0', 1)).toBeUndefined();
    expect(outline.adjacentPage('missing', 1)).toBeUndefined();
  });

  it('says how far through the story a page is, not counting the opening page', () => {
    expect(outline.progress(START_PAGE)).toBe(0);
    expect(outline.progress('One')).toBe(1 / 6);
    expect(outline.progress('Two')).toBe(4 / 6);
    expect(outline.progress('Three-0')).toBe(1);
    expect(outline.progress('missing')).toBe(0);
  });

  it('numbers a section among its part’s sections, but not a part’s own page', () => {
    expect(outline.sectionNumber('One-1')).toEqual({ number: 2, count: 2 });
    expect(outline.sectionNumber('Three-0')).toEqual({ number: 1, count: 1 });
    expect(outline.sectionNumber('One')).toBeNull();
    expect(outline.sectionNumber(START_PAGE)).toBeNull();
  });
});
