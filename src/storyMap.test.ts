import { describe, expect, it } from 'vitest';

import { stepThroughMap, type MapPart } from './StoryMap';

const part = (title: string, sections: number): MapPart => ({
  title,
  pages: [
    { id: title, title },
    ...Array.from({ length: sections }, (_, i) => ({ id: `${title}-${i}`, title: `${i}` })),
  ],
});

const parts = [part('One', 2), part('Two', 0), part('Three', 1)];

describe('stepping through the story map', () => {
  it('goes through a part’s pages in order, its own page first', () => {
    expect(stepThroughMap(parts, { part: 0, page: 0 }, 1)).toEqual({ part: 0, page: 1 });
    expect(stepThroughMap(parts, { part: 0, page: 2 }, -1)).toEqual({ part: 0, page: 1 });
  });

  it('crosses into the next part at its own page, and back to the last page of the one before', () => {
    expect(stepThroughMap(parts, { part: 0, page: 2 }, 1)).toEqual({ part: 1, page: 0 });
    expect(stepThroughMap(parts, { part: 1, page: 0 }, 1)).toEqual({ part: 2, page: 0 });
    expect(stepThroughMap(parts, { part: 2, page: 0 }, -1)).toEqual({ part: 1, page: 0 });
    expect(stepThroughMap(parts, { part: 1, page: 0 }, -1)).toEqual({ part: 0, page: 2 });
  });

  it('stops at either end of the story', () => {
    expect(stepThroughMap(parts, { part: 0, page: 0 }, -1)).toBeNull();
    expect(stepThroughMap(parts, { part: 2, page: 1 }, 1)).toBeNull();
  });
});
