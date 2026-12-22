/**
 * Read-only import of the real story from Notion.
 *
 * Fetches the page's complete block tree, plus the page Markdown and comments
 * needed to find footnotes, dynamic numbers and glossary entries, downloads its images into content/images/, and
 * writes the story to content/story.json in
 * the shape the reader renders (see `src/model.ts`, and `scripts/snapshot.ts`
 * for what's kept). Commit that on a branch and open a pull request: its
 * preview build shows the story, its diff shows what changed, and merging
 * publishes it. See docs/publishing.md.
 *
 *   NOTION_API_TOKEN=... NOTION_PAGE_ID=... npm run import:notion
 *
 * The integration needs the "Read content" and "Read comments" capabilities,
 * and must be connected to the page.
 *
 * If the result would be incomplete (e.g. a footnote that can't be placed),
 * nothing is saved and the script exits with an error.
 * `npm run import:notion -- --allow-incomplete` saves it anyway, for a look;
 * don't publish an incomplete snapshot.
 *
 * Reading order: `importNotion` (the whole sequence), then its helpers, then
 * the Notion API client. The script is started at the very bottom.
 */

import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';

import { interpretAnnotations } from '../src/annotations.ts';
import type { Block, RichText, StoredStory } from '../src/model.ts';
import { findAnchors, firstComments, type NotionComment } from './anchors.ts';
import { anchorAnnotations, selectAnnotations, type BlockComment } from './annotations.ts';
import { renderStoryMarkdown } from './markdown.ts';
import { isSubpageBlock } from '../src/subpageBlocks.ts';
import { localizeImages, writeImages } from './images.ts';
import { blockLink, notionPlaces, withNotionLinks } from './notionLinks.ts';
import { checkDemoUrls, demosOnMain, describeDemoUrl, fetchPulls, isBroken } from './demoUrls.ts';
import { publishedStory, serializeStory } from './snapshot.ts';
import { withExamples } from '../src/regex.ts';
import { COMMIT_FILE } from './contentPin.ts';

/** The published story, committed to the repository and built into the site. */
const STORY_FILE = join(import.meta.dirname, '..', 'content', 'story.json');
const MARKDOWN_FILE = join(import.meta.dirname, '..', 'content', 'story.md');

// Demo addresses that are broken or stale, each with a link to its block
// in Notion, for the content pull request (see scripts/demoUrlStatus.ts). Not committed.
const DEMO_URLS_FILE = join(import.meta.dirname, '..', 'demo-urls.json');

// Save a snapshot even if it's incomplete (for a look, not for publishing).
const ALLOW_INCOMPLETE = process.argv.includes('--allow-incomplete');

// A page ID, with or without dashes.
const PAGE_ID_PATTERN = withExamples(
  /^(?:[0-9a-f]{32}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i,
  {
    matches: {
      '965fc5b8e2dc4c979ee582f68d17c408': '965fc5b8e2dc4c979ee582f68d17c408',
      '965fc5b8-e2dc-4c97-9ee5-82f68d17c408': '965fc5b8-e2dc-4c97-9ee5-82f68d17c408',
    },
    rejects: [
      '965fc5b8',
      'https://www.notion.so/965fc5b8e2dc4c979ee582f68d17c408',
      '965fc5b8-e2dc4c979ee582f68d17c408',
    ],
  },
);

async function importNotion() {
  const pageId = process.env.NOTION_PAGE_ID;
  if (!pageId || !PAGE_ID_PATTERN.test(pageId)) {
    throw new Error('Set NOTION_PAGE_ID to a page UUID.');
  }

  const client = createNotionClient({ token: process.env.NOTION_API_TOKEN });
  const status = createStatus();

  // 1. The content itself: the title and the full block tree. This is the
  //    slow part: one request per block that has children.
  status.update('Fetching page title…');
  const title = await client.pageTitle(pageId);

  status.update('Fetching blocks…');
  const blocks = await client.tree(pageId, (count) => status.update(`Fetching blocks… ${count} so far`));
  status.done(`Fetched ${plural(countBlocks(blocks), 'block')}`);

  // 2. Annotations (footnotes and the like): anchors come from the page
  //    Markdown, and what they say from the comments on each anchored block.
  // The story's page, and each page embedded in it (e.g. "About…"), which the
  // site shows on its own (see src/subpages.ts), with its own Markdown.
  status.update('Fetching page Markdown…');
  const subpageIds = blocks.filter(isSubpageBlock).map((block) => block.id);
  const markdowns: PageMarkdown[] = [];
  for (const id of [pageId, ...subpageIds]) {
    markdowns.push(await client.pageMarkdown(id));
  }
  const anchors = markdowns.flatMap((each) => findAnchors(each.markdown));
  const markdown: PageMarkdown = {
    markdown: '',
    truncated: markdowns.some((each) => each.truncated),
    unknown_block_ids: markdowns.flatMap((each) => each.unknown_block_ids),
  };
  status.done(
    `Fetched page Markdown${subpageIds.length > 0 ? ` (and ${plural(subpageIds.length, 'subpage')})` : ''}: ` +
      plural(anchors.length, 'commented span'),
  );

  // A few blocks at a time (the client keeps to Notion's rate limit), kept in the blocks' order.
  const commentedBlocks = [...new Set(anchors.map((anchor) => anchor.blockId))];
  let fetchedBlocks = 0;
  const perBlock = await mapConcurrently(commentedBlocks, COMMENT_FETCHES, async (blockId) => {
    const found = (await client.comments(blockId)).map((comment) => ({ ...comment, block_id: blockId }));
    fetchedBlocks += 1;
    status.update(`Fetching comments… ${fetchedBlocks} of ${commentedBlocks.length} blocks`);
    return found;
  });
  const comments: BlockComment[] = perBlock.flat();
  status.done(`Fetched ${plural(comments.length, 'comment')} from ${plural(commentedBlocks.length, 'block')}`);

  const annotations = selectAnnotations(comments);
  const anchored = anchorAnnotations(blocks, anchors, annotations);

  // 3. Images: downloaded now, written only once the import is known to be complete.
  const images = await localizeImages(anchored.blocks, fetch, (done, total) =>
    status.update(`Downloading images… ${done} of ${total}`),
  );
  status.done(`Downloaded ${plural(images.files.length, 'image')}`);

  // Whether main has every demo the story uses (see scripts/demoUrls.ts).
  // GitHub is asked only if there are addresses on preview builds.
  const needsPulls = JSON.stringify(images.blocks).includes('-fakestory.alanjay1.workers.dev');
  const pulls = needsPulls
    ? await fetchPulls(process.env.GITHUB_REPOSITORY ?? 'acjay/fakestory', process.env.GITHUB_TOKEN)
    : [];
  const demoUrls = checkDemoUrls(images.blocks, pulls, demosOnMain());

  // What the site will make of the annotations, to check them now.
  const stored: StoredStory = { title, blocks: images.blocks, annotations };
  const { story, problems: annotationProblems } = interpretAnnotations(stored);

  // 4. Report. Counts, IDs and links only, never story text, so the output is safe to share.
  const places = notionPlaces(pageId, blocks, comments);
  console.log('');
  console.log('Block counts:', countBlockTypes(blocks));
  console.log('Annotations:', countAnnotations(annotations));
  console.log(`Footnotes: ${Object.keys(story.footnotes).length}.`);
  console.log(`Glossary entries: ${Object.keys(story.glossary).length}.`);
  if (images.uncaptioned.length > 0) {
    console.warn(
      withNotionLinks(
        `Note: ${plural(images.uncaptioned.length, 'image')} without a caption. Captions are also the images' text ` +
          `for screen readers, so consider adding them in Notion: ${images.uncaptioned.join(', ')}`,
        places,
      ),
    );
  }

  if (demoUrls.length > 0) {
    const broken = demoUrls.filter(isBroken).length;
    console.warn(
      `Note: ${demoUrls.length} demo ${demoUrls.length === 1 ? 'address needs' : 'addresses need'} updating, ` +
        `${broken} of them broken (main doesn't have the demo they use). The content pull request lists them:`,
    );
    for (const found of demoUrls) {
      console.warn(`  ${describeDemoUrl(found)}\n    ${blockLink(found.block, places) ?? found.block}`);
    }
  }
  await writeFile(
    DEMO_URLS_FILE,
    JSON.stringify(demoUrls.map((found) => ({ ...found, link: blockLink(found.block, places) }))),
  );

  // 5. Save, but never pass off a partial snapshot as complete.
  const problems = [
    ...incompleteSnapshotProblems(markdown, anchored.problems),
    ...annotationProblems,
    ...renamedAnnotationProblems(comments),
    ...images.problems,
  ];
  for (const problem of problems) {
    console.warn(withNotionLinks(`Problem: ${problem}`, places));
  }

  if (problems.length > 0 && !ALLOW_INCOMPLETE) {
    throw new Error(
      `Import incomplete (${plural(problems.length, 'problem')}). Nothing was saved; content/story.json is unchanged.\n` +
        'To save it anyway for a look (not for publishing), run: npm run import:notion -- --allow-incomplete',
    );
  }

  await writeImages(dirname(STORY_FILE), images.files);
  await writeStory(stored);
  // content/ no longer holds the pinned commit, so the next build or `npm run content:pull` fetches it again.
  await rm(COMMIT_FILE, { force: true });
  console.log(
    `Saved ${relative(process.cwd(), STORY_FILE)} and story.md, with ${plural(images.files.length, 'image')} in content/images/`,
  );
  if (problems.length > 0) {
    console.warn('Warning: saved an INCOMPLETE snapshot (--allow-incomplete). Don’t publish it.');
  }
  console.log(
    'Next: review the diff, commit it on a branch, and open a pull request to preview it. Merging publishes it.',
  );
}

/**
 * Everything that makes a snapshot incomplete. The block tree itself is
 * always complete: any failure while fetching it stops the import. But the
 * footnotes depend on the page Markdown, which Notion may cut short or which
 * may leave out blocks it can't express, and on anchors being placed.
 */
export function incompleteSnapshotProblems(
  markdown: Pick<PageMarkdown, 'truncated' | 'unknown_block_ids'>,
  footnoteProblems: string[],
): string[] {
  const problems: string[] = [];

  if (markdown.truncated) {
    problems.push('Notion truncated the page Markdown, so footnotes near the end may be missing.');
  }
  if (markdown.unknown_block_ids.length > 0) {
    problems.push(
      `The page Markdown left out ${plural(markdown.unknown_block_ids.length, 'block')}, ` +
        `so footnotes in them may be missing: ${markdown.unknown_block_ids.join(', ')}`,
    );
  }

  return [...problems, ...footnoteProblems];
}

/**
 * Progress messages on stderr. In a terminal, `update` rewrites a single
 * status line in place; `done` finishes it with the elapsed time and moves
 * on. When output isn't a terminal (e.g. redirected to a file), only the
 * `done` lines are printed.
 */
function createStatus() {
  const live = process.stderr.isTTY;
  let stepStart = Date.now();

  const clearLine = () => {
    if (live) {
      process.stderr.write('\r\x1b[2K');
    }
  };

  return {
    update(text: string) {
      if (live) {
        clearLine();
        process.stderr.write(text);
      }
    },

    done(text: string) {
      const seconds = Math.round((Date.now() - stepStart) / 1000);
      clearLine();
      process.stderr.write(`${text}${seconds > 0 ? ` (${seconds}s)` : ''}\n`);
      stepStart = Date.now();
    },
  };
}

/**
 * Write the snapshot and its Markdown rendering (content/story.md, for
 * readable diffs; see scripts/markdown.ts). Each goes to a temporary file
 * first, then is renamed into place. Renames are atomic, so a failed or
 * interrupted run never leaves a half-written snapshot, and the last good
 * snapshot survives until a new one is complete.
 */
async function writeStory(stored: StoredStory) {
  const published = publishedStory(stored);
  const files = [
    { path: STORY_FILE, contents: serializeStory(published) },
    { path: MARKDOWN_FILE, contents: renderStoryMarkdown(interpretAnnotations(published).story) },
  ];

  await mkdir(dirname(STORY_FILE), { recursive: true });
  for (const file of files) {
    await writeFile(`${file.path}.tmp`, file.contents);
  }

  for (const file of files) {
    await rename(`${file.path}.tmp`, file.path);
  }
}

/**
 * Comments in an earlier form that no longer counts: "Coming soon" is now
 * "Unreleased:". Left alone, the import would release the part it's on.
 */
export function renamedAnnotationProblems(comments: NotionComment[]): string[] {
  return [...firstComments(comments)]
    .filter(([, comment]) => /^\s*coming soon\s*$/i.test(comment.rich_text.map((run) => run.plain_text).join('')))
    .map(([id]) => `Comment ${id} says "Coming soon": write "Unreleased:" instead.`);
}

/** How many annotations of each kind, e.g. { footnote: 30, glossary: 12 }. */
function countAnnotations(annotations: StoredStory['annotations'] = {}): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const { name } of Object.values(annotations)) {
    counts[name] = (counts[name] ?? 0) + 1;
  }
  return counts;
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function countBlocks(blocks: Block[]): number {
  return blocks.reduce((total, block) => total + 1 + countBlocks(block.children ?? []), 0);
}

function countBlockTypes(blocks: Block[], counts: Record<string, number> = {}) {
  for (const block of blocks) {
    counts[block.type] = (counts[block.type] ?? 0) + 1;

    if (block.children) {
      countBlockTypes(block.children, counts);
    }
  }

  return counts;
}

// ---------------------------------------------------------------------------
// Notion API client
//
// A minimal, read-only client for the few endpoints the import needs.
// Requests are made one at a time to stay under Notion's rate limit (an
// average of ~3 requests per second).
// ---------------------------------------------------------------------------

const NOTION_API = 'https://api.notion.com/v1';

// The page Markdown endpoint needs a recent API version.
const NOTION_VERSION = '2025-09-03';

/**
 * Requests start at least this far apart, to average just under Notion's 3 requests a second.
 * It spaces their starts, not the gaps after their answers, so requests in flight together
 * (see COMMENT_FETCHES) still keep to the limit.
 */
const REQUEST_SPACING_MS = 350;

/** How many blocks' comments are fetched at once: enough to keep a request starting every REQUEST_SPACING_MS. */
const COMMENT_FETCHES = 4;

/** One initial attempt plus up to four retries, for temporary failures only. */
const MAX_ATTEMPTS = 5;

/** Rate limits and server-side errors: worth retrying, unlike 4xx access errors. */
const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);

/** Never honor a `Retry-After` longer than this. */
const MAX_RETRY_AFTER_SECONDS = 60;

/** The API's maximum page size for paginated lists. */
const PAGE_SIZE = '100';

/**
 * The parts of a Notion block we rely on. The rest of the API response is
 * kept as-is, so the snapshot stays a faithful copy of what Notion returned.
 */
export type NotionBlock = Block & {
  has_children: boolean;
  children?: NotionBlock[];
};

/** One page of a paginated list endpoint. */
type ListPage<T> = {
  results: T[];
  has_more: boolean;
  next_cursor?: string | null;
};

export type PageMarkdown = {
  markdown: string;
  truncated: boolean;
  unknown_block_ids: string[];
};

type PageProperties = {
  properties?: Record<string, { type: string; title?: RichText[] }>;
};

export type NotionClientOptions = {
  token: string | undefined;

  // Injectable so tests can run without the network or real delays.
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
};

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Exported for tests.
export function createNotionClient({ token, fetchImpl = fetch, sleep = delay, now = Date.now }: NotionClientOptions) {
  if (!token) {
    throw new Error('NOTION_API_TOKEN is required.');
  }

  // When the next request may start: each takes the next slot, REQUEST_SPACING_MS after the last.
  let nextSlot = 0;
  async function waitForSlot() {
    const at = Math.max(now(), nextSlot);
    nextSlot = at + REQUEST_SPACING_MS;
    const wait = at - now();
    if (wait > 0) {
      await sleep(wait);
    }
  }

  /**
   * GET an API path. Temporary failures (rate limits, server errors and
   * dropped connections) are retried with backoff; anything else, such as a
   * missing page or a bad token, fails immediately.
   */
  async function get<T>(path: string): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      await waitForSlot();
      const canRetry = attempt < MAX_ATTEMPTS;

      let response: Response;
      try {
        response = await fetchImpl(`${NOTION_API}/${path}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Notion-Version': NOTION_VERSION,
          },
        });
      } catch {
        // Network failure: no response at all.
        if (canRetry) {
          await sleep(backoffMs(attempt));
          continue;
        }
        throw new Error(`Could not reach Notion after ${MAX_ATTEMPTS} attempts. Check your connection.`);
      }

      if (RETRYABLE_STATUSES.has(response.status) && canRetry) {
        await sleep(retryDelayMs(response, attempt));
        continue;
      }

      // Deliberately vague: error bodies can echo request details.
      if (!response.ok) {
        const advice = RETRYABLE_STATUSES.has(response.status)
          ? ` after ${MAX_ATTEMPTS} attempts. Notion may be having trouble; try again later.`
          : '. Check integration access and capabilities.';
        throw new Error(`Notion request failed (HTTP ${response.status})${advice}`);
      }

      return (await response.json()) as T;
    }
  }

  /** GET every item of a paginated list, following cursors. */
  async function getAll<T>(path: string, params: Record<string, string> = {}): Promise<T[]> {
    const all: T[] = [];
    let cursor: string | null = null;

    do {
      const query = new URLSearchParams({ ...params, page_size: PAGE_SIZE });
      if (cursor) {
        query.set('start_cursor', cursor);
      }

      const page = await get<ListPage<T>>(`${path}?${query}`);

      // Fail loudly on a malformed response, rather than return a partial list.
      if (!Array.isArray(page.results)) {
        throw new Error('Unexpected response: results missing.');
      }
      if (page.has_more && !page.next_cursor) {
        throw new Error('Unexpected response: pagination cursor missing.');
      }

      all.push(...page.results);
      cursor = page.has_more ? (page.next_cursor ?? null) : null;
    } while (cursor);

    return all;
  }

  /**
   * Fetch a block's full subtree, depth first, attaching each block's children
   * as a `children` array (the API itself only returns one level at a time).
   * `onProgress` is called with the running total of blocks fetched.
   */
  async function tree(rootId: string, onProgress?: (blocksFetched: number) => void): Promise<NotionBlock[]> {
    let fetched = 0;

    async function subtree(blockId: string, ancestors: ReadonlySet<string>): Promise<NotionBlock[]> {
      // Guards against synced blocks or links that loop back on themselves.
      if (ancestors.has(blockId)) {
        throw new Error('Cyclic block tree detected.');
      }
      const path = new Set(ancestors).add(blockId);

      const blocks = await getAll<NotionBlock>(`blocks/${encodeURIComponent(blockId)}/children`);
      fetched += blocks.length;
      onProgress?.(fetched);

      for (const block of blocks) {
        if (block.has_children) {
          block.children = await subtree(block.id, path);
        }
      }

      return blocks;
    }

    return subtree(rootId, new Set());
  }

  /** The page's title, as plain text. */
  async function pageTitle(pageId: string): Promise<string> {
    const page = await get<PageProperties>(`pages/${encodeURIComponent(pageId)}`);
    const title = Object.values(page.properties ?? {}).find((property) => property.type === 'title')?.title ?? [];

    return title.map((run) => run.plain_text).join('');
  }

  /** The whole page as Notion-flavored Markdown, which includes comment anchors. */
  async function pageMarkdown(pageId: string): Promise<PageMarkdown> {
    return get<PageMarkdown>(`pages/${encodeURIComponent(pageId)}/markdown`);
  }

  /** The open (unresolved) comments on a block. */
  async function comments(blockId: string): Promise<NotionComment[]> {
    return getAll<NotionComment>('comments', { block_id: blockId });
  }

  return { tree, pageTitle, pageMarkdown, comments };
}

/** Prefer the server's `Retry-After`; otherwise back off exponentially. */
function retryDelayMs(response: Response, attempt: number): number {
  const seconds = Number(response.headers.get('retry-after'));

  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.min(seconds, MAX_RETRY_AFTER_SECONDS) * 1000;
  }

  return backoffMs(attempt);
}

/** 1s, 2s, 4s, 8s, … after the first, second, third, fourth failure. */
function backoffMs(attempt: number): number {
  return 1000 * 2 ** (attempt - 1);
}

// ---------------------------------------------------------------------------
// Run, but only when executed directly (not when imported by tests).
// ---------------------------------------------------------------------------

if (import.meta.main) {
  try {
    await importNotion();
  } catch (error) {
    // Clear any in-progress status line, so the error starts on its own line.
    if (process.stderr.isTTY) {
      process.stderr.write('\r\x1b[2K');
    }
    console.error(error instanceof Error ? error.message : 'Notion import failed.');
    process.exitCode = 1;
  }
}

/**
 * `work` on each item, at most `limit` at once, the results in the items' order. The first
 * failure fails the whole, and no more items are started after it.
 */
export async function mapConcurrently<T, R>(items: T[], limit: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  let failed = false;
  const worker = async () => {
    while (!failed && next < items.length) {
      const index = next++;
      try {
        results[index] = await work(items[index]);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
