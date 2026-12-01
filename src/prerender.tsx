/**
 * The story's pages as HTML, for the build to write to their own files
 * (scripts/prerender.ts). Built for Node, with the same story and image
 * addresses as the site's own script, which then takes over each page
 * (sectionsMain.tsx).
 */

import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';

import { isUnreleased, withComingSoon } from './comingSoon';
import { currentStory } from './loadStory';
import { SectionReader } from './SectionReader';
import { GLOSSARY_PAGE, pageHref, pageTitle, sectionPages, START_PAGE, type SectionPage } from './sectionPages';
import { pageDescription, shareTags, SITE_DESCRIPTION } from './shareTags';
import { buildStoryLinks } from './storyLinks';

export type RenderedPage = {
  /** Its address, e.g. "/hertz-and-cents/". */
  path: string;
  title: string;
  html: string;

  /** Tags for its <head>: what link previews show (see shareTags.ts). */
  head: string;
};

export function renderPages(): RenderedPage[] {
  const fullStory = currentStory();
  // Pages as most readers see them: unreleased sections hidden (see comingSoon.ts).
  const story = withComingSoon(fullStory, { hide: true });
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

    // A section left out (its part coming soon) keeps its address: it shows
    // its part's page, whose address the page then takes (see SectionReader).
    const leftOut = page.blocks.filter(isUnreleased).flatMap((block) => links.anchorFor(block.id) ?? []);

    return [{ path, title, html, head }, ...leftOut.map((anchor) => ({ path: pageHref(anchor), title, html, head }))];
  });

  // The glossary's page, once there's a glossary.
  const glossary =
    Object.keys(story.glossary).length > 0
      ? [
          {
            path: pageHref(GLOSSARY_PAGE),
            title: `Glossary · ${story.title}`,
            html: render(GLOSSARY_PAGE),
            head: shareTags({
              title: 'Glossary',
              path: pageHref(GLOSSARY_PAGE),
              description: `The terms used in ${story.title}, with what they mean.`,
            }),
          },
        ]
      : [];

  return [...sections, ...glossary];
}

/**
 * A page's title in link previews, which show the site's name on a line of
 * their own: a section's title and its part, e.g. "Where we're going · Intro",
 * or a part's own name on its first page.
 */
export function previewTitle(page: SectionPage): string {
  return page.partTitle ? `${page.title} · ${page.partTitle}` : page.title;
}
