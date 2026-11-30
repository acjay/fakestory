import { useMemo } from 'react';

import { Blocks } from './BlockView';
import { LinksMenu } from './HeaderLinks';
import type { Story } from './model';
import { ReferencesProvider } from './references';
import { buildStoryLinks, StoryLinksProvider } from './storyLinks';

/**
 * The full page: site header, title, and the story's blocks.
 */
export function Reader({ story }: { story: Story }) {
  // Links within the story, resolved once for the whole page.
  const links = useMemo(() => buildStoryLinks(story.blocks), [story.blocks]);

  return (
    <ReferencesProvider value={{ glossary: story.glossary, footnotes: story.footnotes }}>
      <StoryLinksProvider value={links}>
        <main id="main" className="shell">
          {/* Stays at the top as the story scrolls, with its menus. */}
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
              <LinksMenu />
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
        </main>
      </StoryLinksProvider>
    </ReferencesProvider>
  );
}
