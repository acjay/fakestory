import { storyFrom } from './annotations';
import { fixture } from './fixture';
import type { Story, StoredStory } from './model';
import { withSubpages } from './subpages';

/**
 * The published story, if there is one: content/story.json, written by
 * `npm run import:notion` and committed to the repository. It's bundled at
 * build time, so every build (local, preview, production) shows exactly the
 * committed story. Until the first import, there's no file, and the reader
 * shows the invented fixture instead.
 */
const published = import.meta.glob<StoredStory>('/content/story.json', { eager: true, import: 'default' });

/** The story as saved, before its annotations are turned into footnotes and the like. */
const stored: StoredStory | undefined = published['/content/story.json'];

// Interpreted once: the story never changes while the site runs. Its
// subpages are split off, to be shown on their own pages.
const story = withSubpages(stored ? storyFrom(stored) : fixture);

export function currentStory(): Story {
  return story;
}

/** Kept async so the reader could load content lazily later without changing callers. */
export async function loadStory(): Promise<Story> {
  return currentStory();
}
