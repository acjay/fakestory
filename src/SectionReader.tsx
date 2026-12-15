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
import { SiteBackground, Splash } from './Splash';
import { StoryMap, storyMap, storyProgress, type MapPart } from './StoryMap';
import { PageProgressContext, type PageProgress } from './pageProgress';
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

  // An address naming a place rather than a page (e.g. a section of a part
  // that's unreleased) opens the page it's on.
  const resolvedId = [...pages, ...subpages].some((each) => each.id === pageId) ? pageId : pageId && pageOf.get(pageId);

  // What the address shows, and its page's id (see viewOf).
  const view = viewOf(pageId, resolvedId ?? null, pages, subpages);
  const currentId = view.kind === 'section' || view.kind === 'subpage' ? view.page.id : OWN_PAGE_IDS[view.kind];
  const page = view.kind === 'section' ? view.page : null;
  const index = page ? pages.indexOf(page) : -1;

  // The glossary's page lists where each term is used.
  const usages = useMemo(
    () => (view.kind === 'glossary' ? glossaryUsages(pages, story.glossary) : undefined),
    [view.kind, pages, story.glossary],
  );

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
    if (view.kind !== 'glossary' && pageId !== null && resolvedId && resolvedId !== pageId && !revealsUnreleased()) {
      const place = leftOut.has(pageId) ? location.hash : `#${pageId}`;
      history.replaceState(null, '', pageHref(resolvedId) + place);
      scrollToHash();
    }
  }, [view.kind, pageId, resolvedId, leftOut]);

  // The page's title in the browser.
  const title = viewTitle(view, story.title);
  useEffect(() => {
    document.title = title;
  }, [title]);

  // Where a heading is: on the page it starts, or a place on the page it's on.
  const hrefFor = (anchor: string) =>
    pageHref(pageOf.get(anchor) ?? START_PAGE, leftOut.has(anchor) ? undefined : anchor);

  return (
    <ReferencesProvider value={{ glossary: story.glossary, footnotes: story.footnotes }}>
      <StoryLinksProvider value={pageLinks}>
        {/* The opening page keeps its splash behind the title instead. */}
        {page?.id !== START_PAGE && <SiteBackground />}
        <main id="main" className="shell">
          <SiteHeader
            contents={contents}
            hrefFor={hrefFor}
            current={page && page.id !== START_PAGE ? page.id : null}
            alternate={{
              href: allOnOnePageHref(page && page.id !== START_PAGE ? page.id : undefined),
              label: 'Read it all on one page',
            }}
            hasGlossary={Object.keys(story.glossary).length > 0}
            subpages={subpages}
            homeHref="/"
            progress={page ? storyProgress(map, page.id) : undefined}
          />

          <InStoryContext.Provider value={true}>
            {view.kind === 'glossary' ? (
              <article>
                <GlossaryPage usages={usages} />
              </article>
            ) : view.kind === 'contents' ? (
              <ContentsPage parts={contents} hrefFor={hrefFor} />
            ) : view.kind === 'notFound' ? (
              <NotFound />
            ) : view.kind === 'subpage' ? (
              <article>
                <div className="reading section-page">
                  <section className="section-heading">
                    <h2>{view.page.title}</h2>
                  </section>
                  <Blocks blocks={view.page.blocks} />
                </div>
              </article>
            ) : (
              <article>
                {/* Where this page is in the story: its part, and what's before and after. */}
                <StoryMap
                  parts={map}
                  current={view.page.id}
                  previous={pages[index - 1] && { href: pageHref(pages[index - 1].id), title: pages[index - 1].title }}
                  next={pages[index + 1] && { href: pageHref(pages[index + 1].id), title: pages[index + 1].title }}
                />

                {view.page.id === START_PAGE && (
                  <div className="hero has-splash">
                    <Splash />
                    <h1>{story.title}</h1>
                  </div>
                )}

                <div className="reading section-page">
                  <PageProgressContext.Provider value={progressOf(map, view.page)}>
                    <Blocks blocks={view.page.blocks} />
                  </PageProgressContext.Provider>
                </div>

                <PageLinks previous={pages[index - 1]} next={pages[index + 1]} isStart={view.page.id === START_PAGE} />
              </article>
            )}
          </InStoryContext.Provider>

          <SiteFooter />
        </main>
      </StoryLinksProvider>
    </ReferencesProvider>
  );
}

/**
 * What a page's address shows: one of the story's sections, a subpage (e.g.
 * "About…"), or one of the site's own pages. An address that's none of
 * these, nor a place on one, isn't found; no address is the opening page.
 */
type View =
  | { kind: 'section'; page: SectionPage }
  | { kind: 'subpage'; page: SectionPage }
  | { kind: 'glossary' }
  | { kind: 'contents' }
  | { kind: 'notFound' };

/** The site's own pages' ids, which are their addresses. */
const OWN_PAGE_IDS = { glossary: GLOSSARY_PAGE, contents: CONTENTS_PAGE, notFound: NOT_FOUND_PAGE };

/** `resolvedId` is the page `pageId` names, or the page with the place it names on it. */
function viewOf(pageId: string | null, resolvedId: string | null, pages: SectionPage[], subpages: SectionPage[]): View {
  if (pageId === GLOSSARY_PAGE) {
    return { kind: 'glossary' };
  }
  if (pageId === CONTENTS_PAGE) {
    return { kind: 'contents' };
  }
  if (pageId !== null && !resolvedId) {
    return { kind: 'notFound' };
  }

  const subpage = subpages.find((each) => each.id === resolvedId);
  if (subpage) {
    return { kind: 'subpage', page: subpage };
  }
  return { kind: 'section', page: pages.find((each) => each.id === (resolvedId ?? START_PAGE)) ?? pages[0] };
}

/** The browser's title for what an address shows. */
function viewTitle(view: View, storyTitle: string): string {
  switch (view.kind) {
    case 'glossary':
      return glossaryTitle(storyTitle);
    case 'contents':
      return contentsTitle(storyTitle);
    case 'notFound':
      return notFoundTitle(storyTitle);
    default:
      return pageTitle(view.page, storyTitle);
  }
}

/** The browser's title for the glossary's page. */
export function glossaryTitle(storyTitle: string): string {
  return `Glossary · ${storyTitle}`;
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

/** How far into its part a page is, beside its title: none on the opening page, or a part of one page. */
function progressOf(map: MapPart[], page: SectionPage): PageProgress | null {
  const part = map.find((each) => each.pages.some((each) => each.id === page.id));
  const first = page.blocks[0];
  // A part that's only its own page has no way through it to show.
  if (!part || part.pages.length < 2 || !first?.type.startsWith('heading_')) {
    return null;
  }
  const index = part.pages.findIndex((each) => each.id === page.id);
  return { blockId: first.id, label: `${index + 1} of ${part.pages.length}` };
}
