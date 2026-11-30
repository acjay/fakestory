import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';

import './style.css';

import { loadStory } from './loadStory';
import { SectionReader } from './SectionReader';
import { pageIdFromPath } from './sectionPages';

// The story a section at a time: the page from the address, e.g. /hertz-and-cents/.
const container = document.getElementById('root')!;
const pageId = pageIdFromPath(location.pathname);

loadStory().then(
  (story) => {
    const reader = (
      <StrictMode>
        <SectionReader story={story} pageId={pageId} />
      </StrictMode>
    );

    // Built pages arrive already drawn (scripts/prerender.ts); the dev server's arrive empty.
    if (container.hasChildNodes()) {
      hydrateRoot(container, reader);
    } else {
      createRoot(container).render(reader);
    }
  },

  // Only reachable when loading the local snapshot, in development.
  (error: unknown) =>
    createRoot(container).render(
      <pre className="load-error">{error instanceof Error ? error.message : String(error)}</pre>,
    ),
);
