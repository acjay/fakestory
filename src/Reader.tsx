import { useEffect, useMemo } from 'react';

import { Blocks } from './BlockView';
import { storyContents } from './contents';
import { ContentsMenu } from './ContentsMenu';
import { ControlsMenu } from './ControlsMenu';
import { InStoryContext } from './demos/inStory';
import { LinksMenu, type AlternateView } from './HeaderLinks';
import type { ContentsPart } from './contents';
import type { Story } from './model';
import { ReferencesProvider } from './references';
import { buildStoryLinks, StoryLinksProvider } from './storyLinks';

/**
 * The full page: site header, title, and the story's blocks.
 */
export function Reader({ story }: { story: Story }) {
  // Links within the story, resolved once for the whole page.
  const links = useMemo(() => buildStoryLinks(story.blocks), [story.blocks]);
  const contents = useMemo(() => storyContents(story.blocks, links), [story.blocks, links]);

  // Opened at a place in the story (e.g. /#hertz-and-cents): go there, now that it's drawn.
  useEffect(() => {
    const target = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    target?.scrollIntoView();
  }, []);

  return (
    <ReferencesProvider value={{ glossary: story.glossary, footnotes: story.footnotes }}>
      <StoryLinksProvider value={links}>
        <main id="main" className="shell">
          <SiteHeader contents={contents} alternate={{ href: '/sections/', label: 'Read one section at a time' }} />

          {/* Demos in the story use the header's controls, not their own ♪ button. */}
          <InStoryContext.Provider value={true}>
            <article>
              <div className="hero">
                <h1>{story.title}</h1>
              </div>

              <div className="reading">
                <Blocks blocks={story.blocks} />
              </div>
            </article>
          </InStoryContext.Provider>
        </main>
      </StoryLinksProvider>
    </ReferencesProvider>
  );
}

/**
 * The site header, which stays at the top as the story scrolls: the brand,
 * and the contents, controls and links menus. Shared by both ways of reading.
 */
export function SiteHeader({
  contents,
  hrefFor,
  alternate,
}: {
  contents: ContentsPart[];
  hrefFor?: (anchor: string) => string;
  alternate?: AlternateView;
}) {
  return (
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
        <ContentsMenu parts={contents} hrefFor={hrefFor} />
        <ControlsMenu />
        <LinksMenu alternate={alternate} />
      </div>
    </header>
  );
}
