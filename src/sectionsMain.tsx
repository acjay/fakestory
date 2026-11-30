import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import './style.css';

import { loadStory } from './loadStory';
import { SectionReader } from './SectionReader';

// The story a section at a time: the page from the address, e.g. ?s=hertz-and-cents.
const root = createRoot(document.getElementById('root')!);
const pageId = new URLSearchParams(location.search).get('s');

loadStory().then(
  (story) =>
    root.render(
      <StrictMode>
        <SectionReader story={story} pageId={pageId} />
      </StrictMode>,
    ),

  // Only reachable when loading the local snapshot, in development.
  (error: unknown) =>
    root.render(<pre className="load-error">{error instanceof Error ? error.message : String(error)}</pre>),
);
