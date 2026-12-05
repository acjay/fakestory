/**
 * The story's pages as HTML, for the build to write to their own files
 * (scripts/prerender.ts). Built for Node, with the same story and image
 * addresses as the site's own script, which then takes over each page
 * (sectionsMain.tsx).
 */

import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';

import { withUnreleased } from './unreleased';
import { currentStory } from './loadStory';
import { SectionReader } from './SectionReader';
import { contentsTitle, glossaryTitle, notFoundTitle } from './SectionReader';
import {
  CONTENTS_PAGE,
  GLOSSARY_PAGE,
  NOT_FOUND_PAGE,
  pageHref,
  pageTitle,
  sectionPages,
  START_PAGE,
  type SectionPage,
} from './sectionPages';
import { pageDescription, shareTags, SITE_DESCRIPTION, SITE_URL } from './shareTags';
import { buildStoryLinks } from './storyLinks';

export type RenderedPage = {
  /** Its address, e.g. "/hertz-and-cents/". */
  path: string;
  title: string;
  html: string;

  /** Tags for its <head>: what link previews show (see shareTags.ts). */
  head: string;

  /** Left out of the sitemap: an address showing another page, or the not-found page. */
  unlisted?: true;
};

/** Where the not-found page is written; Cloudflare serves it for any unknown address. */
export const NOT_FOUND_PATH = '/404.html';

export function renderPages(): RenderedPage[] {
  const fullStory = currentStory();
  // Pages as most readers see them: unreleased sections hidden (see unreleased.ts).
  const story = withUnreleased(fullStory, { hide: true });
  const pages = sectionPages(story.blocks, buildStoryLinks(story.blocks), story.title);

  const render = (pageId: string | null) =>
    renderToString(
      <StrictMode>
        <SectionReader story={fullStory} pageId={pageId} />
      </StrictMode>,
    );

  const links = buildStoryLinks(story.blocks);
  const sections = pages.flatMap((page) => {
    const path = pageHref(page.id);
    const title = pageTitle(page, story.title);
    // The opening page speaks for the whole story.
    const description = page.id === START_PAGE ? SITE_DESCRIPTION : pageDescription(page.blocks);
    const head = shareTags({ title: previewTitle(page), path, description });
    const html = render(page.id === START_PAGE ? null : page.id);

    // A section without a page of its own (its part unreleased, or one page)
    // keeps its address: it shows its part's page, whose address the page
    // then takes, at the section's place if it's there (see SectionReader).
    const sectionsHere = page.blocks
      .filter((block) => block.type === 'heading_2' && block !== page.blocks[0])
      .flatMap((block) => links.anchorFor(block.id) ?? []);

    return [
      { path, title, html, head },
      ...sectionsHere.map((anchor) => ({ path: pageHref(anchor), title, html, head, unlisted: true as const })),
    ];
  });

  // Each subpage's page, e.g. "About…" (see subpages.ts).
  const subpages = (story.subpages ?? []).map((subpage) => {
    const path = pageHref(subpage.id);
    return {
      path,
      title: pageTitle({ ...subpage, partTitle: null }, story.title),
      html: render(subpage.id),
      head: shareTags({ title: subpage.title, path, description: pageDescription(subpage.blocks) }),
    };
  });

  // The full table of contents.
  const contentsPage: RenderedPage = {
    path: pageHref(CONTENTS_PAGE),
    title: contentsTitle(story.title),
    html: render(CONTENTS_PAGE),
    head: shareTags({
      title: 'Table of contents',
      path: pageHref(CONTENTS_PAGE),
      description: `Every part and section of ${story.title}, with what each one is about.`,
    }),
  };

  // The glossary's page, once there's a glossary.
  const glossary =
    Object.keys(story.glossary).length > 0
      ? [
          {
            path: pageHref(GLOSSARY_PAGE),
            title: glossaryTitle(story.title),
            html: render(GLOSSARY_PAGE),
            head: shareTags({
              title: 'Glossary',
              path: pageHref(GLOSSARY_PAGE),
              description: `The terms used in ${story.title}, with what they mean.`,
            }),
          },
        ]
      : [];

  // For addresses that aren't the site's. Kept out of searches, though its 404 status does that too.
  const notFound: RenderedPage = {
    path: NOT_FOUND_PATH,
    title: notFoundTitle(story.title),
    html: render(NOT_FOUND_PAGE),
    head: '<meta name="robots" content="noindex" />',
    unlisted: true,
  };

  return [...sections, contentsPage, ...subpages, ...glossary, notFound];
}

/** The sitemap: every page's own address, for search engines (see public/robots.txt). */
export function sitemap(pages: RenderedPage[]): string {
  const urls = pages
    .filter((page) => !page.unlisted)
    .map((page) => `  <url><loc>${escapeXml(SITE_URL + page.path)}</loc></url>`);

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * A page's title in link previews, which show the site's name on a line of
 * their own: a section's title and its part, e.g. "Where we're going · Intro",
 * or a part's own name on its first page.
 */
export function previewTitle(page: SectionPage): string {
  return page.partTitle ? `${page.title} · ${page.partTitle}` : page.title;
}
