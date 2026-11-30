/**
 * The story a section at a time: each part and section on its own page
 * (see sectionPages.ts), with links to the pages before and after it. Pages
 * are /sections/?s=<heading anchor>; the opening page is /sections/. An
 * alternative to reading it all on one page (Reader), with the same header.
 *
 * Links within the story go to the page their target is on, and the
 * contents menu lists pages rather than places on one page.
 */

import { useEffect, useMemo } from 'react';

import { Blocks } from './BlockView';
import { storyContents } from './contents';
import { InStoryContext } from './demos/inStory';
import type { Story } from './model';
import { SiteHeader } from './Reader';
import { ReferencesProvider } from './references';
import { pageHref, pagesByAnchor, sectionPages, START_PAGE, type SectionPage } from './sectionPages';
import { buildStoryLinks, StoryLinksProvider, type StoryLinks } from './storyLinks';

export function SectionReader({ story, pageId }: { story: Story; pageId: string | null }) {
  const links = useMemo(() => buildStoryLinks(story.blocks), [story.blocks]);
  const contents = useMemo(() => storyContents(story.blocks, links), [story.blocks, links]);
  const pages = useMemo(() => sectionPages(story.blocks, links, story.title), [story.blocks, links, story.title]);
  const pageOf = useMemo(() => pagesByAnchor(pages, links), [pages, links]);

  // An unknown page (e.g. a section renamed in Notion) opens on the first.
  const index = Math.max(
    0,
    pages.findIndex((page) => page.id === (pageId ?? START_PAGE)),
  );
  const page = pages[index];

  // Links within the story: to a place on this page, or to the page it's on.
  const pageLinks: StoryLinks = useMemo(
    () => ({
      anchorFor: links.anchorFor,
      resolve: (href) => {
        const resolved = links.resolve(href);
        const anchor = resolved?.slice(1);
        const target = anchor ? pageOf.get(anchor) : undefined;
        return target && target !== page.id ? pageHref(target, anchor) : resolved;
      },
    }),
    [links, pageOf, page.id],
  );

  // The page's title in the browser, and its place, if the address names one.
  useEffect(() => {
    document.title = page.id === START_PAGE ? story.title : `${page.title} · ${story.title}`;
    const target = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    target?.scrollIntoView();
  }, [page, story.title]);

  return (
    <ReferencesProvider value={{ glossary: story.glossary, footnotes: story.footnotes }}>
      <StoryLinksProvider value={pageLinks}>
        <main id="main" className="shell">
          <SiteHeader
            contents={contents}
            hrefFor={(anchor) => pageHref(pageOf.get(anchor) ?? START_PAGE, anchor)}
            alternate={{ href: `/#${page.id === START_PAGE ? 'main' : page.id}`, label: 'Read it all on one page' }}
          />

          <InStoryContext.Provider value={true}>
            <article>
              {page.id === START_PAGE ? (
                <div className="hero">
                  <h1>{story.title}</h1>
                </div>
              ) : (
                page.partTitle && <p className="section-page-part">{page.partTitle}</p>
              )}

              <div className="reading section-page">
                <Blocks blocks={page.blocks} />
              </div>

              <PageLinks previous={pages[index - 1]} next={pages[index + 1]} />
            </article>
          </InStoryContext.Provider>
        </main>
      </StoryLinksProvider>
    </ReferencesProvider>
  );
}

/** Links to the pages before and after this one, at the foot of the page. */
function PageLinks({ previous, next }: { previous?: SectionPage; next?: SectionPage }) {
  return (
    <nav className="section-page-links" aria-label="Sections">
      {previous ? (
        <a className="section-page-link is-previous" href={pageHref(previous.id)} rel="prev">
          <span className="section-page-link-label">‹ Previous</span>
          <span className="section-page-link-title">{previous.title}</span>
        </a>
      ) : (
        <span />
      )}
      {next && (
        <a className="section-page-link is-next" href={pageHref(next.id)} rel="next">
          <span className="section-page-link-label">Next ›</span>
          <span className="section-page-link-title">{next.title}</span>
        </a>
      )}
    </nav>
  );
}
