/**
 * The content pull request's demo addresses: labels, a comment and a
 * "Demo addresses" status that holds up the merge until every demo the
 * story embeds works on fakestory.music.
 *
 * Run by scripts/republish-pr.sh after the import, with the pull request's
 * number and head commit as arguments, the comment's first line in COMMENT,
 * and GITHUB_TOKEN and GITHUB_REPOSITORY set. The import leaves what it
 * found in demo-urls.json (see scripts/demoUrls.ts).
 *
 * - Any address not at fakestory.music in Notion: label "stale demo URLs",
 *   listed in the comment with a link to its block, to fix in Notion.
 * - Any broken one (its code isn't on main): label "broken demo URLs", the
 *   status fails, and the comment says why and what to do.
 * - Otherwise the status waits until fakestory.music has the code of each
 *   address the import moved there: its build stamp (/build.json) names a
 *   commit that includes the merge. Then it checks that each demo page the
 *   story embeds loads there.
 */
import { existsSync, readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

import type { Block, RichText, StoredStory } from '../src/model.ts';
import { CLOUDFLARE_APP, type CheckRun } from './deploy-labels.ts';
import { explainDemoUrl, isBroken, SITE, type DemoUrl } from './demoUrls.ts';
import { createGitHub } from './github.ts';

export const LABELS = {
  stale: {
    name: 'stale demo URLs',
    color: 'd93f0b',
    description: 'The story in Notion has demo addresses that aren’t at fakestory.music',
  },
  broken: {
    name: 'broken demo URLs',
    color: 'b60205',
    description: 'The story embeds demos whose code isn’t on main, so they’d stop working',
  },
};

export const STATUS_CONTEXT = 'Demo addresses';

/** How long to wait for a deploy, and how often to look. */
const DEPLOY_TIMEOUT_MS = 20 * 60 * 1000;
const POLL_MS = 20 * 1000;

export type FoundDemoUrl = DemoUrl & { link: string | null };

/** The comment: its first line, then the broken addresses, then the ones that only need updating in Notion. */
export function commentMarkdown(lead: string, found: FoundDemoUrl[]): string {
  const item = (each: FoundDemoUrl) =>
    `- ${each.link ? `[\`${each.where}\`](${each.link})` : `\`${each.where}\``}: ${explainDemoUrl(each)}.`;

  const broken = found.filter(isBroken);
  const stale = found.filter((each) => !isBroken(each));
  const sections = [lead];

  if (broken.length > 0) {
    sections.push(
      `**❌ Broken demo addresses: don't merge yet.** Published, ${broken.length === 1 ? 'this' : 'these'} would ` +
        `stop working, because the demo's code isn't on main. Each says why, and what to do:\n\n` +
        broken.map(item).join('\n'),
    );
  }
  if (stale.length > 0) {
    sections.push(
      '**Demo addresses to update in Notion.** These aren’t at fakestory.music in Notion, but are published ' +
        'there, so they work. Change them in Notion to clear the label:\n\n' +
        stale.map(item).join('\n'),
    );
  }

  return sections.join('\n\n');
}

/** The state of a commit's production deploy, from Cloudflare's latest check on it. */
export function deployState(checkRuns: CheckRun[]): 'deployed' | 'deploying' | 'failed' | 'none' {
  const latest = checkRuns
    .filter((run) => run.app?.slug === CLOUDFLARE_APP)
    .reduce<CheckRun | null>((newest, run) => (newest === null || run.id > newest.id ? run : newest), null);

  if (!latest) {
    return 'none';
  }
  if (latest.status !== 'completed') {
    return 'deploying';
  }
  return latest.conclusion === 'success' ? 'deployed' : 'failed';
}

/** The commits that must be live: each moved address's merge into main, once each. */
export function commitsToWaitFor(found: DemoUrl[]): string[] {
  return [
    ...new Set(
      found.flatMap((each) =>
        each.outcome.kind === 'settled' && each.outcome.mainCommit ? [each.outcome.mainCommit] : [],
      ),
    ),
  ];
}

/** The pull requests behind the moved addresses, e.g. ["#169", "#170"]. */
function pullsFor(found: DemoUrl[]): string[] {
  return [
    ...new Set(
      found.flatMap((each) => (each.outcome.why === 'merged' && each.outcome.pull ? [`#${each.outcome.pull}`] : [])),
    ),
  ];
}

/** The live site's build stamp (see scripts/prerender.ts), or null if it has none. */
async function liveStamp(): Promise<{ commit: string | null; builtAt: string } | null> {
  try {
    const response = await fetch(`${SITE}/build.json?at=${Date.now()}`, { cache: 'no-store' });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

/** Every demo page the story embeds or links to at fakestory.music, once each. */
export function siteDemoPages(story: Pick<StoredStory, 'blocks'> & { subpages?: { blocks: Block[] }[] }): string[] {
  const pages = new Set<string>();

  const add = (url: string | null | undefined) => {
    if (!url?.startsWith(`${SITE}/demos/`)) {
      return;
    }
    pages.add(`${SITE}${new URL(url).pathname}`);
  };

  const visit = (blocks: Block[]) => {
    for (const block of blocks) {
      const content = block[block.type] as { url?: string; rich_text?: RichText[]; caption?: RichText[] } | undefined;
      if (block.type === 'embed') {
        add(content?.url);
      }
      for (const run of [...(content?.rich_text ?? []), ...(content?.caption ?? [])]) {
        add(run.text?.link?.url ?? run.href);
      }
      visit(block.children ?? []);
    }
  };

  visit(story.blocks);
  for (const subpage of story.subpages ?? []) {
    visit(subpage.blocks);
  }
  return [...pages].sort();
}

async function main() {
  const [number, sha] = process.argv.slice(2);
  const { GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_SERVER_URL, GITHUB_RUN_ID, COMMENT = '' } = process.env;
  if (!number || !sha || !GITHUB_TOKEN || !GITHUB_REPOSITORY) {
    throw new Error('Usage: node scripts/demoUrlStatus.ts <pull request number> <head commit>, with GITHUB_TOKEN set.');
  }

  const github = createGitHub(GITHUB_TOKEN, GITHUB_REPOSITORY);
  const runUrl = GITHUB_RUN_ID ? `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}` : undefined;
  const setStatus = (state: 'pending' | 'success' | 'failure', description: string, targetUrl = runUrl) =>
    github.call('POST', `/statuses/${sha}`, {
      state,
      context: STATUS_CONTEXT,
      description: description.slice(0, 140),
      ...(targetUrl ? { target_url: targetUrl } : {}),
    });

  const found: FoundDemoUrl[] = existsSync('demo-urls.json') ? JSON.parse(readFileSync('demo-urls.json', 'utf8')) : [];
  const broken = found.filter(isBroken);

  // 1. Labels and the comment.
  for (const [label, applies] of [
    [LABELS.stale, found.length > 0],
    [LABELS.broken, broken.length > 0],
  ] as const) {
    if (applies) {
      await github.addLabel(Number(number), label);
    } else {
      await github.removeLabel(Number(number), label.name);
    }
  }
  const comment = await github.call<{ html_url: string }>('POST', `/issues/${number}/comments`, {
    body: commentMarkdown(COMMENT, found),
  });

  // 2. Broken: nothing to wait for.
  if (broken.length > 0) {
    await setStatus(
      'failure',
      `${broken.length} demo ${broken.length === 1 ? 'address' : 'addresses'} would break: see the comment for why`,
      comment.html_url,
    );
    console.error(`${broken.length} broken demo addresses; see ${comment.html_url}`);
    process.exitCode = 1;
    return;
  }

  // 3. Wait until the live site has each moved address's code: its build
  //    stamp names a commit that includes the merge that brought it to main.
  //    Without a stamp to go by, wait for main's latest deploy instead.
  const needed = commitsToWaitFor(found);
  const live = new Set<string>();
  if (needed.length > 0) {
    await setStatus('pending', `Waiting for fakestory.music to include ${pullsFor(found).join(', ')}`);
  }
  const deadline = Date.now() + DEPLOY_TIMEOUT_MS;
  for (;;) {
    const stamp = await liveStamp();
    let ready: boolean;

    if (stamp?.commit) {
      for (const commit of needed.filter((commit) => !live.has(commit))) {
        const { status } = await github.call<{ status: string }>('GET', `/compare/${commit}...${stamp.commit}`);
        if (status === 'ahead' || status === 'identical') {
          live.add(commit);
        }
      }
      ready = needed.every((commit) => live.has(commit));
      console.log(`fakestory.music is ${stamp.commit.slice(0, 7)}: ${live.size} of ${needed.length} merges live`);
    } else {
      const main = await github.call<{ sha: string }>('GET', '/commits/main');
      const { check_runs: checkRuns } = await github.call<{ check_runs: CheckRun[] }>(
        'GET',
        `/commits/${main.sha}/check-runs?per_page=100`,
      );
      const state = deployState(checkRuns);
      console.log(`No build stamp on fakestory.music; main (${main.sha.slice(0, 7)}) is ${state}`);
      if (state === 'failed') {
        await setStatus(
          'failure',
          `main’s latest deploy (${main.sha.slice(0, 7)}) failed, so its demos may not be live`,
        );
        process.exitCode = 1;
        return;
      }
      ready = state === 'deployed';
    }

    if (ready) {
      break;
    }
    if (Date.now() > deadline) {
      await setStatus(
        'failure',
        'fakestory.music didn’t get the demos’ code in 20 minutes. Run the import again to recheck',
      );
      process.exitCode = 1;
      return;
    }
    await delay(POLL_MS);
  }

  // 4. Each demo page the story uses loads on fakestory.music.
  const story = JSON.parse(readFileSync('content/story.json', 'utf8'));
  const missing: string[] = [];
  for (const page of siteDemoPages(story)) {
    const response = await fetch(page, { method: 'HEAD', redirect: 'follow' });
    if (!response.ok) {
      missing.push(page);
    }
  }
  if (missing.length > 0) {
    console.error(`Not on fakestory.music:\n${missing.join('\n')}`);
    await setStatus('failure', `Not on fakestory.music: ${missing.map((page) => new URL(page).pathname).join(', ')}`);
    process.exitCode = 1;
    return;
  }

  await setStatus('success', 'Every demo the story embeds is live on fakestory.music');
}

if (import.meta.main) {
  await main();
}
