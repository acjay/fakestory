import { createContext, useContext } from 'react';

/**
 * How far into its part a page is, e.g. "2 of 9", shown at the right of its
 * title line: the heading of the page's first block, `blockId`.
 */
export type PageProgress = { blockId: string; label: string };

export const PageProgressContext = createContext<PageProgress | null>(null);

/** The progress to show beside this heading, if it's the page's title. */
export function usePageProgress(blockId: string): string | null {
  const progress = useContext(PageProgressContext);
  return progress?.blockId === blockId ? progress.label : null;
}
