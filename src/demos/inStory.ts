/**
 * Whether a demo is in the story, rather than on its own page (e.g. embedded
 * in Notion). In the story, the site header has the shared controls, so
 * demos leave out their own ♪ button.
 */

import { createContext } from 'react';

export const InStoryContext = createContext(false);
