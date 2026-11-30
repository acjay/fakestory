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
          <SiteHeader contents={contents} alternate={{ href: '/', label: 'Read one section at a time' }} />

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
  current = null,
  alternate,
  pager,
}: {
  contents: ContentsPart[];
  hrefFor?: (anchor: string) => string;

  /** The heading of the page being read, if any, for the contents menu to mark. */
  current?: string | null;

  /** The other way of reading the story, linked from the contents and links menus. */
  alternate?: AlternateView;

  /** Reading a section at a time: the pages before and after this one. */
  pager?: { previous?: { href: string; title: string }; next?: { href: string; title: string } };
}) {
  return (
    <header className="site-header">
      <a href={pager ? '/' : '#main'} className="brand">
        <span className="brand-mark" aria-hidden="true">
          ♫
        </span>
        <span className="brand-name">
          The Fake Story
          <br />
          of Music
        </span>
      </a>
      <div className="site-header-end">
        {/* Previous and next, always in the same place, for paging through quickly. */}
        {pager && (
          <nav className="header-pager" aria-label="Sections">
            <PagerLink to={pager.previous} label="Previous" icon="‹" />
            <PagerLink to={pager.next} label="Next" icon="›" />
          </nav>
        )}
        <ContentsMenu parts={contents} hrefFor={hrefFor} current={current} footer={alternate} />
        <ControlsMenu />
        <LinksMenu alternate={alternate} />
      </div>
    </header>
  );
}

/** A previous or next button in the header, or a disabled one at either end. */
function PagerLink({ to, label, icon }: { to?: { href: string; title: string }; label: string; icon: string }) {
  if (!to) {
    return (
      <span className="header-menu-button is-disabled" aria-hidden="true">
        {icon}
      </span>
    );
  }
  return (
    <a
      href={to.href}
      className="header-menu-button"
      aria-label={`${label}: ${to.title}`}
      title={`${label}: ${to.title}`}
    >
      <span aria-hidden="true">{icon}</span>
    </a>
  );
}
