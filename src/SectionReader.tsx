/**
 * The story a section at a time: each part and section on its own page
 * (see sectionPages.ts), with links to the pages before and after it. Pages
 * are /<heading anchor>/; the opening page is /. The site's main way of
 * reading the story; it's also all on one page, at /all/ (Reader).
 *
 * The build renders each page to its own HTML file (scripts/prerender.ts), so
 * a page shows before its script runs. Once it has, links between pages
 * switch the page in place, without loading another file.
 *
 * Links within the story go to the page their target is on, and the
 * contents menu lists pages rather than places on one page.
 */

import { useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';

import { Blocks } from './BlockView';
import { isLeftOut, revealsUnreleased, useUnreleased } from './unreleased';
import { ContentsPage } from './ContentsPage';
import { GlossaryPage } from './glossary';
import { glossaryUsages } from './glossaryUsages';
import { storyContents } from './contents';
import { InStoryContext } from './demos/inStory';
import type { Story } from './model';
import { SiteFooter, SiteHeader } from './Reader';
import { ReferencesProvider } from './references';
import {
  allOnOnePageHref,
  CONTENTS_PAGE,
  GLOSSARY_PAGE,
  NOT_FOUND_PAGE,
  pageHref,
  pageIdFromPath,
  pagesByAnchor,
  pageTitle,
  sectionPages,
  START_PAGE,
  type SectionPage,
} from './sectionPages';
import { Splash } from './Splash';
import { StoryMap, storyMap, storyProgress } from './StoryMap';
import { buildStoryLinks, StoryLinksProvider, type StoryLinks } from './storyLinks';

/** `pageId` is the page to open on, from the address; null for the opening page. */
export function SectionReader({ story: fullStory, pageId: initialPageId }: { story: Story; pageId: string | null }) {
  const story = useUnreleased(fullStory);

  // Subpages (e.g. "About…") have pages too, outside the sections' order (see subpages.ts).
  const subpages = useMemo(
    () => (story.subpages ?? []).map((subpage) => ({ ...subpage, partTitle: null })),
    [story.subpages],
  );

  // Links and anchors cover the subpages too, after the story, so the story's own anchors don't change.
  const links = useMemo(
    () => buildStoryLinks([...story.blocks, ...subpages.flatMap((subpage) => subpage.blocks)]),
    [story.blocks, subpages],
  );
  const contents = useMemo(() => storyContents(story.blocks, links), [story.blocks, links]);
  const pages = useMemo(() => sectionPages(story.blocks, links, story.title), [story.blocks, links, story.title]);
  const map = useMemo(() => storyMap(pages), [pages]);
  const pageOf = useMemo(() => pagesByAnchor([...pages, ...subpages], links), [pages, subpages, links]);

  // Sections left out (their part unreleased): links to them go to their part's page, with no place on it.
  const leftOut = useMemo(
    () => new Set(story.blocks.filter(isLeftOut).flatMap((block) => links.anchorFor(block.id) ?? [])),
    [story.blocks, links],
  );

  const [pageId, setPageId] = useState(initialPageId);
  useInPlaceNavigation([...pages, ...subpages], setPageId);

  // The glossary has a page too, outside the sections' order, with where each term is used.
  const isGlossary = pageId === GLOSSARY_PAGE;
  const usages = useMemo(
    () => (isGlossary ? glossaryUsages(pages, story.glossary) : undefined),
    [isGlossary, pages, story.glossary],
  );

  // So does the full table of contents.
  const isContents = pageId === CONTENTS_PAGE;

  // An address naming a place rather than a page (e.g. a section of a part
  // that's unreleased) opens the page it's on; an unknown one says it's not found.
  const resolvedId = [...pages, ...subpages].some((each) => each.id === pageId) ? pageId : pageId && pageOf.get(pageId);
  const subpage = subpages.find((each) => each.id === resolvedId);
  const isNotFound = !isGlossary && !isContents && pageId !== null && !resolvedId;
  const index = Math.max(
    0,
    pages.findIndex((each) => each.id === (resolvedId ?? START_PAGE)),
  );
  const page = pages[index];

  // Pages that aren't one of the story's sections.
  const isOwnPage = isGlossary || isContents || isNotFound || Boolean(subpage);
  const currentId = isGlossary
    ? GLOSSARY_PAGE
    : isContents
      ? CONTENTS_PAGE
      : isNotFound
        ? NOT_FOUND_PAGE
        : (subpage?.id ?? page.id);

  // Links within the story: to a place on this page, or to the page it's on.
  const pageLinks: StoryLinks = useMemo(
    () => ({
      anchorFor: links.anchorFor,
      resolve: (href) => {
        const resolved = links.resolve(href);
        const anchor = resolved?.slice(1);
        const target = anchor ? pageOf.get(anchor) : undefined;
        return target && target !== currentId ? pageHref(target, anchor) : resolved;
      },
    }),
    [links, pageOf, currentId],
  );

  // An address for a place without its page (e.g. "/#the-sharps", from a link to the story
  // on one page) shows the page that place is on.
  useEffect(() => {
    const anchor = decodeURIComponent(location.hash.slice(1));
    const target = initialPageId === null && anchor ? pageOf.get(anchor) : undefined;
    if (target && target !== START_PAGE) {
      history.replaceState(null, '', pageHref(target, anchor));
      flushSync(() => setPageId(target));
    }
    scrollToHash();
  }, [initialPageId, pageOf]);

  // Opened at a place's address, e.g. a section of a part that's one page:
  // show the page's own, at that place, if it's on the page. (Not when
  // unreleased sections are about to show: one of them may be the place.)
  useEffect(() => {
    if (!isGlossary && pageId !== null && resolvedId && resolvedId !== pageId && !revealsUnreleased()) {
      const place = leftOut.has(pageId) ? location.hash : `#${pageId}`;
      history.replaceState(null, '', pageHref(resolvedId) + place);
      scrollToHash();
    }
  }, [isGlossary, pageId, resolvedId, leftOut]);

  // The page's title in the browser.
  useEffect(() => {
    document.title = isGlossary
      ? `Glossary · ${story.title}`
      : isContents
        ? contentsTitle(story.title)
        : isNotFound
          ? notFoundTitle(story.title)
          : pageTitle(subpage ?? page, story.title);
  }, [isGlossary, isContents, isNotFound, subpage, page, story.title]);

  // Where a heading is: on the page it starts, or a place on the page it's on.
  const hrefFor = (anchor: string) =>
    pageHref(pageOf.get(anchor) ?? START_PAGE, leftOut.has(anchor) ? undefined : anchor);

  return (
    <ReferencesProvider value={{ glossary: story.glossary, footnotes: story.footnotes }}>
      <StoryLinksProvider value={pageLinks}>
        <main id="main" className="shell">
          <SiteHeader
            contents={contents}
            hrefFor={hrefFor}
            current={isOwnPage || page.id === START_PAGE ? null : page.id}
            alternate={{
              href: allOnOnePageHref(isOwnPage || page.id === START_PAGE ? undefined : page.id),
              label: 'Read it all on one page',
            }}
            hasGlossary={Object.keys(story.glossary).length > 0}
            subpages={subpages}
            homeHref="/"
            pager={
              isOwnPage
                ? undefined
                : {
                    previous: pages[index - 1] && {
                      href: pageHref(pages[index - 1].id),
                      title: pages[index - 1].title,
                    },
                    next: pages[index + 1] && { href: pageHref(pages[index + 1].id), title: pages[index + 1].title },
                  }
            }
            progress={isOwnPage ? undefined : storyProgress(map, page.id)}
          />

          <InStoryContext.Provider value={true}>
            {isGlossary ? (
              <article>
                <GlossaryPage usages={usages} />
              </article>
            ) : isContents ? (
              <ContentsPage parts={contents} hrefFor={hrefFor} />
            ) : isNotFound ? (
              <NotFound />
            ) : subpage ? (
              <article>
                <div className="reading section-page">
                  <section className="section-heading">
                    <h2>{subpage.title}</h2>
                  </section>
                  <Blocks blocks={subpage.blocks} />
                </div>
              </article>
            ) : (
              <article>
                {/* Where this page is in the story: its part, and what's before and after. */}
                <StoryMap parts={map} current={page.id} />

                {page.id === START_PAGE && (
                  <div className="hero has-splash">
                    <Splash />
                    <h1>{story.title}</h1>
                  </div>
                )}

                <div className="reading section-page">
                  <Blocks blocks={page.blocks} />
                </div>

                <PageLinks previous={pages[index - 1]} next={pages[index + 1]} isStart={page.id === START_PAGE} />
              </article>
            )}
          </InStoryContext.Provider>

          <SiteFooter />
        </main>
      </StoryLinksProvider>
    </ReferencesProvider>
  );
}

/** The browser's title for the full table of contents. */
export function contentsTitle(storyTitle: string): string {
  return `Table of contents · ${storyTitle}`;
}

/** The browser's title for the not-found page. */
export function notFoundTitle(storyTitle: string): string {
  return `Page not found · ${storyTitle}`;
}

/** For an address that isn't one of the site's, e.g. mistyped. */
function NotFound() {
  return (
    <article>
      <div className="reading section-page not-found">
        <section className="section-heading">
          <h2>Page not found</h2>
        </section>
        <p>There’s nothing at this address. It may have been mistyped, or the page may have moved.</p>
        <p>
          <a href="/">Start reading from the beginning</a>, or pick a part from the contents menu above.
        </p>
      </div>
    </article>
  );
}

/**
 * Links to the pages before and after this one, at the foot of the page. On
 * the opening page, the way in: the next page alone, in the middle, gently
 * pulsing.
 */
function PageLinks({ previous, next, isStart }: { previous?: SectionPage; next?: SectionPage; isStart: boolean }) {
  return (
    <nav className={`section-page-links${isStart ? ' is-start' : ''}`} aria-label="Sections">
      {previous ? (
        <a className="section-page-link is-previous" href={pageHref(previous.id)} rel="prev">
          <span className="section-page-link-label">‹ Previous</span>
          <span className="section-page-link-title">{previous.title}</span>
        </a>
      ) : (
        !isStart && <span />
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

/**
 * Follows links to other pages of the story in place: the address changes and
 * the new page shows, without loading another file. Back and forward work
 * the same way. Links elsewhere, and clicks meant for a new tab, are left to
 * the browser.
 */
function useInPlaceNavigation(pages: SectionPage[], show: (pageId: string | null) => void) {
  useEffect(() => {
    const pageIds = new Set([...pages.map((page) => page.id), GLOSSARY_PAGE, CONTENTS_PAGE]);

    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const link = event.target instanceof Element ? event.target.closest('a') : null;
      if (!link || link.target || link.hasAttribute('download')) {
        return;
      }

      // Only addresses of this story's pages: not /all/, /demos/, or other sites.
      const url = new URL(link.href, location.href);
      const pageId = pageIdFromPath(url.pathname);
      if (url.origin !== location.origin || (pageId !== null && !pageIds.has(pageId))) {
        return;
      }

      // A place on this page: the browser jumps there itself. And an address
      // with a query (e.g. ?unreleased=0) loads, so the page reads it, as does
      // one with a text fragment (a glossary term's usage), which only the
      // browser can find and highlight, as a page loads.
      if ((url.pathname === location.pathname && url.hash) || url.search || url.hash.startsWith('#:~:')) {
        return;
      }

      event.preventDefault();
      history.pushState(null, '', url.href);

      // To the top before the new page shows, not only after: shown first, a shorter page
      // would leave the old place past its end, and the browser pulling it back can leave
      // phones' view a little down the page, under the header, even once at the top.
      if (!url.hash) {
        scrollTo(0, 0);
      }
      flushSync(() => show(pageId));
      if (!scrollToHash()) {
        scrollTo(0, 0);
      }
    };

    // Back and forward. Drawn at once, so the browser can put back where the reader was.
    const onPopState = () => flushSync(() => show(pageIdFromPath(location.pathname)));

    document.addEventListener('click', onClick);
    addEventListener('popstate', onPopState);
    return () => {
      document.removeEventListener('click', onClick);
      removeEventListener('popstate', onPopState);
    };
  }, [pages, show]);
}

/** Scrolls to the place the address names, if it's on the page. Returns whether it did. */
function scrollToHash(): boolean {
  const target = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  target?.scrollIntoView();
  return target !== null;
}
