import { describe, expect, it } from 'vitest';

import { stepThroughMap } from './StoryMap';
import type { OutlinePart, StoryOutline } from './storyOutline';

const part = (title: string, sections: number): OutlinePart => ({
  title,
  pages: [
    { id: title, title },
    ...Array.from({ length: sections }, (_, i) => ({ id: `${title}-${i}`, title: `${i}` })),
  ],
});

const outline: StoryOutline = { parts: [part('One', 2), part('Two', 0), part('Three', 1)] };

describe('stepping through the story map', () => {
  it('goes through a part’s pages in order, its own page first', () => {
    expect(stepThroughMap(outline, { part: 0, page: 0 }, 1)).toEqual({ part: 0, page: 1 });
    expect(stepThroughMap(outline, { part: 0, page: 2 }, -1)).toEqual({ part: 0, page: 1 });
  });

  it('crosses into the next part at its own page, and back to the last page of the one before', () => {
    expect(stepThroughMap(outline, { part: 0, page: 2 }, 1)).toEqual({ part: 1, page: 0 });
    expect(stepThroughMap(outline, { part: 1, page: 0 }, 1)).toEqual({ part: 2, page: 0 });
    expect(stepThroughMap(outline, { part: 2, page: 0 }, -1)).toEqual({ part: 1, page: 0 });
    expect(stepThroughMap(outline, { part: 1, page: 0 }, -1)).toEqual({ part: 0, page: 2 });
  });

  it('stops at either end of the story', () => {
    expect(stepThroughMap(outline, { part: 0, page: 0 }, -1)).toBeNull();
    expect(stepThroughMap(outline, { part: 2, page: 1 }, 1)).toBeNull();
  });
});
