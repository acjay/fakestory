import { useMemo } from 'react';

import { Blocks } from './BlockView';
import { HeaderLinks } from './HeaderLinks';
import type { Story } from './model';
import { ReferencesProvider } from './references';
import { buildStoryLinks, StoryLinksProvider } from './storyLinks';

/**
 * The full page: site header, title hero, the story's blocks, and footer.
 *
 * TODO: The footer copy is hard-coded prototype text. Decide which parts
 * should come from Notion and which belong to the site itself.
 */
export function Reader({ story }: { story: Story }) {
  // Links within the story, resolved once for the whole page.
  const links = useMemo(() => buildStoryLinks(story.blocks), [story.blocks]);

  return (
    <ReferencesProvider value={{ glossary: story.glossary, footnotes: story.footnotes }}>
      <StoryLinksProvider value={links}>
        <main id="main" className="shell">
          <header className="site-header">
            <a href="#main" className="brand">
              <span className="brand-mark" aria-hidden="true">
                ♫
              </span>
              <span>
                The Fake Story
                <br />
                of Music
              </span>
            </a>
            <div className="site-header-end">
              <HeaderLinks />
            </div>
          </header>

          <article>
            <div className="hero">
              <h1>{story.title}</h1>
            </div>

            <div className="reading">
              <Blocks blocks={story.blocks} />
            </div>
          </article>

          <footer>
            <span>The Fake Story of Music</span>
            <span>Prototype · Sample content only</span>
          </footer>
        </main>
      </StoryLinksProvider>
    </ReferencesProvider>
  );
}
