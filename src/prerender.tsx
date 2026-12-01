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
  const story = currentStory();
  const pages = sectionPages(story.blocks, buildStoryLinks(story.blocks), story.title);

  const render = (pageId: string | null) =>
    renderToString(
      <StrictMode>
        <SectionReader story={story} pageId={pageId} />
      </StrictMode>,
    );

  const sections = pages.map((page) => {
    const path = pageHref(page.id);
    const title = pageTitle(page, story.title);
    // The opening page speaks for the whole story.
    const description = page.id === START_PAGE ? SITE_DESCRIPTION : pageDescription(page.blocks);
    return {
      path,
      title,
      html: render(page.id === START_PAGE ? null : page.id),
      // Previews show the site's name on its own line, so their title is the page's alone.
      head: shareTags({ title: page.title, path, description }),
    };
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
