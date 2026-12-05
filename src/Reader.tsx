import { useEffect, useMemo, useState } from 'react';

import { Blocks } from './BlockView';
import { SiteBackground } from './Splash';
import { useUnreleased } from './unreleased';
import { storyContents } from './contents';
import { ContentsMenu } from './ContentsMenu';
import { ControlsMenu } from './ControlsMenu';
import { InStoryContext } from './demos/inStory';
import { DevMenu } from './DevMenu';
import { LinksMenu, type AlternateView } from './HeaderLinks';
import { CONTENTS_PAGE, GLOSSARY_PAGE, pageHref, sectionPages, START_PAGE } from './sectionPages';
import type { ContentsPart } from './contents';
import type { Story, Subpage } from './model';
import { ReferencesProvider } from './references';
import { buildStoryLinks, StoryLinksProvider } from './storyLinks';

/**
 * The full page: site header, title, and the story's blocks.
 */
export function Reader({ story: fullStory }: { story: Story }) {
  // Unreleased parts: their sections hidden, unless ?unreleased (see unreleased.ts).
  const story = useUnreleased(fullStory);

  // Links within the story, resolved once for the whole page.
  const links = useMemo(() => buildStoryLinks(story.blocks), [story.blocks]);
  const contents = useMemo(() => storyContents(story.blocks, links), [story.blocks, links]);

  // Opened at a place in the story (e.g. /#hertz-and-cents): go there, now that it's drawn.
  useEffect(() => {
    const target = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    target?.scrollIntoView();
  }, []);

  // The section under the header, for the link to read it a section at a time.
  const pageIds = useMemo(
    () => sectionPages(story.blocks, links, story.title).map((page) => page.id),
    [story.blocks, links, story.title],
  );
  const currentPage = useSectionUnderHeader(pageIds);

  return (
    <ReferencesProvider value={{ glossary: story.glossary, footnotes: story.footnotes }}>
      <StoryLinksProvider value={links}>
        <SiteBackground />
        <main id="main" className="shell">
          <SiteHeader
            contents={contents}
            current={currentPage === START_PAGE ? null : currentPage}
            alternate={{ href: pageHref(currentPage), label: 'Read one section at a time' }}
            hasGlossary={Object.keys(story.glossary).length > 0}
            subpages={story.subpages}
          />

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

          <SiteFooter />
        </main>
      </StoryLinksProvider>
    </ReferencesProvider>
  );
}

/** The year the story's copyright starts. */
const COPYRIGHT_YEAR = 2026;

/**
 * The foot of every page: who the story belongs to. The site's code is open
 * source, but the story isn't covered by its license (see LICENSE and
 * CONTENT-LICENSE.md).
 */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        © {COPYRIGHT_YEAR} <a href="https://acjay.com">Alan Johnson</a>. The story is all rights reserved.{' '}
        <a href="https://github.com/acjay/fakestory">The site’s code</a> is open source, under the MIT License.
      </p>
    </footer>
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
  hasGlossary = false,
  subpages = [],
  homeHref,
  pager,
  progress,
}: {
  contents: ContentsPart[];
  hrefFor?: (anchor: string) => string;

  /** The heading of the page being read, if any, for the contents menu to mark. */
  current?: string | null;

  /** The other way of reading the story, linked from the foot of the contents menu. */
  alternate?: AlternateView;

  /** Whether the story has a glossary, linked from the foot of the contents menu too. */
  hasGlossary?: boolean;

  /** Pages embedded in the story's page (e.g. "About…"), linked from the foot of the contents menu, after the glossary. */
  subpages?: Pick<Subpage, 'id' | 'title'>[];

  /** Where the brand goes: the opening page, or (by default) the top of this one. */
  homeHref?: string;

  /** Reading a section at a time: the pages before and after this one. */
  pager?: { previous?: { href: string; title: string }; next?: { href: string; title: string } };

  /** Reading a section at a time: how far through the story this page is, 0 to 1, shown as the header's bottom edge. */
  progress?: number;
}) {
  return (
    <header className={`site-header${progress === undefined ? '' : ' has-progress'}`}>
      <a href={homeHref ?? '#main'} className="brand">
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
        <ContentsMenu
          parts={contents}
          contentsHref={pageHref(CONTENTS_PAGE)}
          hrefFor={hrefFor}
          current={current}
          footer={[
            ...(alternate ? [alternate] : []),
            ...(hasGlossary ? [{ href: pageHref(GLOSSARY_PAGE), label: 'Glossary' }] : []),
            ...subpages.map((subpage) => ({ href: pageHref(subpage.id), label: subpage.title })),
          ]}
        />
        <ControlsMenu />
        <LinksMenu />
        <DevMenu />
      </div>

      {progress !== undefined && (
        <div className="site-header-progress" aria-hidden="true">
          <div className="site-header-progress-fill" style={{ width: `${progress * 100}%` }} />
        </div>
      )}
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

/**
 * Which section is being read: the last one whose heading has scrolled up to
 * the header (or the opening, above the first). Updated as the page scrolls.
 */
function useSectionUnderHeader(pageIds: string[]): string {
  const [current, setCurrent] = useState(pageIds[0] ?? START_PAGE);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const headerBottom = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
      let found = pageIds[0] ?? START_PAGE;
      for (const id of pageIds) {
        const heading = document.getElementById(id);
        // A little below the header counts, so a heading just jumped to is "under" it.
        if (heading && heading.getBoundingClientRect().top <= headerBottom + 40) {
          found = id;
        }
      }
      setCurrent(found);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };

    update();
    addEventListener('scroll', onScroll, { passive: true });
    return () => {
      removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [pageIds]);

  return current;
}
