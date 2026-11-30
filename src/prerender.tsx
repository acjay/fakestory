/**
 * The story's pages as HTML, for the build to write to their own files
 * (scripts/prerender.ts). Built for Node, with the same story and image
 * addresses as the site's own script, which then takes over each page
 * (sectionsMain.tsx).
 */

import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';

import { currentStory } from './loadStory';
import { SectionReader } from './SectionReader';
import { GLOSSARY_PAGE, pageHref, pageTitle, sectionPages, START_PAGE } from './sectionPages';
import { buildStoryLinks } from './storyLinks';

export type RenderedPage = {
  /** Its address, e.g. "/hertz-and-cents/". */
  path: string;
  title: string;
  html: string;
};

export function renderPages(): RenderedPage[] {
  const story = currentStory();
  const pages = sectionPages(story.blocks, buildStoryLinks(story.blocks), story.title);

  const render = (pageId: string | null) =>
    renderToString(
      <StrictMode>
        <SectionReader story={story} pageId={pageId} />
      </StrictMode>,
    );

  const sections = pages.map((page) => ({
    path: pageHref(page.id),
    title: pageTitle(page, story.title),
    html: render(page.id === START_PAGE ? null : page.id),
  }));

  // The glossary's page, once there's a glossary.
  const glossary =
    Object.keys(story.glossary).length > 0
      ? [{ path: pageHref(GLOSSARY_PAGE), title: `Glossary · ${story.title}`, html: render(GLOSSARY_PAGE) }]
      : [];

  return [...sections, ...glossary];
}
